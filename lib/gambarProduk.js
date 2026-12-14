import { randomUUID } from 'node:crypto';
import { supabaseAdmin } from './supabase';

// Foto produk disimpan sebagai file di Supabase Storage (bucket publik "produk"),
// bukan teks base64 di tabel produk. Base64 di tabel membuat /api/produk berukuran
// megabyte dan halaman kasir lambat dimuat.
export const BUCKET_FOTO = 'produk';
const MAKS_BYTE = 5 * 1024 * 1024; // batas data sebelum dikecilkan
const LEBAR_MAKS = 480; // cukup untuk kartu produk kasir (± 2x ukuran tampil)

/**
 * Kecilkan gambar (base64 data URL) lalu unggah ke Storage.
 * Mengembalikan URL publik. Nilai selain data URL (tautan https, kosong) dikembalikan apa adanya.
 * Melempar Error bila data gambar tidak valid atau unggahan gagal.
 */
export async function simpanFotoProduk(imageUrl) {
  if (typeof imageUrl !== 'string' || !imageUrl.startsWith('data:')) return imageUrl || null;
  if (!supabaseAdmin) return imageUrl; // mode lokal in-memory: biarkan apa adanya

  const cocok = /^data:(image\/[a-z0-9.+-]+);base64,(.+)$/i.exec(imageUrl);
  if (!cocok) throw new Error('Format foto tidak dikenali. Gunakan file JPG, PNG, atau WEBP.');
  const asli = Buffer.from(cocok[2], 'base64');
  if (asli.length > MAKS_BYTE) throw new Error('Ukuran foto terlalu besar (maks. 5MB).');

  let isi = asli;
  let tipe = cocok[1].toLowerCase();
  let ext = tipe.split('/')[1].replace('jpeg', 'jpg').replace(/[^a-z0-9]/g, '') || 'img';
  try {
    // sharp ikut terpasang bersama Next.js; bila tidak tersedia, foto diunggah tanpa dikecilkan
    const { default: sharp } = await import('sharp');
    isi = await sharp(asli).rotate().resize({ width: LEBAR_MAKS, height: LEBAR_MAKS, fit: 'inside', withoutEnlargement: true }).webp({ quality: 78 }).toBuffer();
    tipe = 'image/webp';
    ext = 'webp';
  } catch (err) {
    console.warn('[Foto produk] Gagal mengecilkan foto, diunggah apa adanya:', err?.message);
  }

  const path = `${randomUUID()}.${ext}`;
  const { error } = await supabaseAdmin.storage.from(BUCKET_FOTO).upload(path, isi, {
    contentType: tipe,
    cacheControl: '31536000', // nama file unik, aman di-cache browser selamanya
    upsert: false
  });
  if (error) throw new Error(`Gagal mengunggah foto: ${error.message}`);
  return supabaseAdmin.storage.from(BUCKET_FOTO).getPublicUrl(path).data.publicUrl;
}
