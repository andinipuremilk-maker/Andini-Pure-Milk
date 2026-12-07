import { NextResponse } from 'next/server';
import { supabaseAdmin, isSupabaseAvailable } from '../../../lib/supabase';

// Ping harian ke Supabase agar project paket gratis tidak di-pause saat tidak ada aktivitas.
// Dipanggil oleh Vercel Schedules (lihat vercel.json), yang mengirim header
// "Authorization: Bearer <CRON_SECRET>" secara otomatis bila env CRON_SECRET diisi.
export async function GET(req) {
  const secret = process.env.CRON_SECRET;
  if (!secret || req.headers.get('authorization') !== `Bearer ${secret}`) {
    return NextResponse.json({ error: 'Tidak diizinkan.' }, { status: 401 });
  }

  if (!(await isSupabaseAvailable()) || !supabaseAdmin) {
    return NextResponse.json({ error: 'Supabase belum dikonfigurasi.' }, { status: 503 });
  }

  try {
    // Query ringan: cukup satu baris agar tercatat sebagai aktivitas database
    const { error } = await supabaseAdmin.from('produk').select('id').limit(1);
    if (error) throw error;
    return NextResponse.json({ ok: true, waktu: new Date().toISOString() });
  } catch (err) {
    console.error('[Keepalive] Ping Supabase gagal:', err);
    return NextResponse.json({ error: 'Ping Supabase gagal.' }, { status: 500 });
  }
}
