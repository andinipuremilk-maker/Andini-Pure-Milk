import { supabaseAdmin, isSupabaseAvailable } from './supabase';
import { db } from './db';

// Jenis perubahan stok manual yang dicatat di riwayat
export const TIPE_MUTASI = ['awal', 'masuk', 'koreksi'];

/** Error dengan status HTTP, untuk diteruskan apa adanya ke klien. */
export class StokError extends Error {
  constructor(message, status = 400) {
    super(message);
    this.status = status;
  }
}

function terjemahkanError(error) {
  const pesan = String(error?.message || '');
  if (pesan.includes('PRODUK_TIDAK_DITEMUKAN')) return new StokError('Produk tidak ditemukan.', 404);
  if (pesan.includes('NILAI_TIDAK_VALID')) return new StokError('Jumlah stok tidak valid.');
  if (pesan.includes('TIPE_TIDAK_VALID')) return new StokError('Jenis perubahan stok tidak valid.');
  // Fungsi / tabel belum dibuat di database
  if (error?.code === 'PGRST202' || error?.code === 'PGRST205' || /mutasi_stok|riwayat_stok/.test(pesan)) {
    return new StokError('Fitur riwayat stok belum aktif. Jalankan supabase/riwayat_stok.sql di Supabase SQL Editor.', 503);
  }
  return new StokError('Gagal menyimpan perubahan stok. Coba lagi.', 500);
}

/**
 * Ubah stok produk dan catat riwayatnya dalam satu langkah.
 * - tipe 'masuk'   : nilai = jumlah barang masuk (> 0), stok bertambah
 * - tipe 'koreksi' : nilai = stok fisik sebenarnya (>= 0), stok diganti
 * - tipe 'awal'    : nilai = stok awal produk baru (>= 0)
 * Mengembalikan baris riwayat (berisi stok_sebelum & stok_sesudah).
 */
export async function catatMutasiStok({ produkId, tipe, nilai, keterangan, pj }) {
  const angka = Number(nilai);
  if (!produkId) throw new StokError('Produk wajib dipilih.');
  if (!TIPE_MUTASI.includes(tipe)) throw new StokError('Jenis perubahan stok tidak valid.');
  if (!Number.isInteger(angka) || angka < 0 || (tipe === 'masuk' && angka === 0)) {
    throw new StokError(tipe === 'masuk' ? 'Jumlah barang masuk minimal 1.' : 'Stok harus berupa angka bulat 0 atau lebih.');
  }
  if (angka > 1000000) throw new StokError('Jumlah stok terlalu besar.');
  const ket = String(keterangan || '').trim().slice(0, 300);
  if (tipe === 'koreksi' && !ket) throw new StokError('Alasan koreksi stok wajib diisi.');

  if (await isSupabaseAvailable() && supabaseAdmin) {
    const { data, error } = await supabaseAdmin.rpc('mutasi_stok', {
      p_produk_id: produkId,
      p_tipe: tipe,
      p_nilai: angka,
      p_keterangan: ket,
      p_pj: pj || '',
    });
    if (error) {
      console.error('[Stok] mutasi_stok gagal:', error);
      throw terjemahkanError(error);
    }
    return data;
  }

  // Database lokal (pengembangan)
  const prod = (db.produk || []).find(p => p.id === produkId);
  if (!prod) throw new StokError('Produk tidak ditemukan.', 404);
  const sebelum = Number(prod.stok ?? 0);
  const sesudah = tipe === 'masuk' ? sebelum + angka : angka;
  prod.stok = sesudah;
  if (!db.riwayatStok) db.riwayatStok = [];
  const baris = {
    id: `rs${Date.now()}${Math.random().toString(36).slice(2, 6)}`,
    produk_id: produkId,
    tipe,
    jumlah: sesudah - sebelum,
    stok_sebelum: sebelum,
    stok_sesudah: sesudah,
    keterangan: ket || null,
    pj: pj || null,
    created_at: new Date().toISOString(),
  };
  db.riwayatStok.unshift(baris);
  return baris;
}

/** Ambil riwayat stok terbaru (opsional per produk). */
export async function ambilRiwayatStok({ produkId, limit = 20 }) {
  const batas = Math.min(Math.max(Number(limit) || 20, 1), 100);
  if (await isSupabaseAvailable() && supabaseAdmin) {
    let q = supabaseAdmin
      .from('riwayat_stok')
      .select('*')
      .order('created_at', { ascending: false })
      .limit(batas);
    if (produkId) q = q.eq('produk_id', produkId);
    const { data, error } = await q;
    if (error) throw terjemahkanError(error);
    return data || [];
  }
  return (db.riwayatStok || [])
    .filter(r => !produkId || r.produk_id === produkId)
    .slice(0, batas);
}
