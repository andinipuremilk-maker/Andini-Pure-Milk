import { NextResponse } from 'next/server';
import { getRequestUser } from '../../../lib/session';
import { catatMutasiStok, ambilRiwayatStok, StokError } from '../../../lib/stok';

// Hanya admin (diatur di proxy.js: resource tanpa kebijakan khusus = admin).

// GET: riwayat perubahan stok. ?produk_id=...&limit=20
export async function GET(req) {
  try {
    const { searchParams } = new URL(req.url);
    const riwayat = await ambilRiwayatStok({
      produkId: searchParams.get('produk_id') || null,
      limit: searchParams.get('limit') || 20,
    });
    return NextResponse.json({ riwayat });
  } catch (err) {
    const status = err instanceof StokError ? err.status : 500;
    return NextResponse.json({ error: err.message || 'Gagal memuat riwayat stok.' }, { status });
  }
}

// POST: barang masuk / koreksi stok. Body: { produk_id, tipe: 'masuk'|'koreksi', nilai, keterangan }
export async function POST(req) {
  try {
    const body = await req.json().catch(() => ({}));
    if (!['masuk', 'koreksi'].includes(body?.tipe)) {
      return NextResponse.json({ error: 'Pilih jenis perubahan: Barang Masuk atau Koreksi Stok.' }, { status: 400 });
    }
    const user = getRequestUser(req);
    const riwayat = await catatMutasiStok({
      produkId: body.produk_id,
      tipe: body.tipe,
      nilai: body.nilai,
      keterangan: body.keterangan,
      pj: user?.nama || '',
    });
    return NextResponse.json({ riwayat });
  } catch (err) {
    const status = err instanceof StokError ? err.status : 500;
    return NextResponse.json({ error: err.message || 'Gagal menyimpan perubahan stok.' }, { status });
  }
}
