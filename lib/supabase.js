import { createClient } from '@supabase/supabase-js';

// Toggle Database Mode:
// false = Pakai database lokal in-memory (sangat cepat, 0ms, offline)
// true  = Pakai Supabase Cloud
// Nilai env dibersihkan dari spasi, baris baru, dan tanda kutip yang sering ikut
// tertempel saat diisi di dashboard hosting (mis. Vercel).
const bersihkanEnv = (v) => (v || '').trim().replace(/^["']|["']$/g, '').trim();

const useSupabase = bersihkanEnv(process.env.USE_SUPABASE).toLowerCase() === 'true';

const supabaseUrl = bersihkanEnv(process.env.NEXT_PUBLIC_SUPABASE_URL).replace(/\/+$/, '');
// Server wajib memakai service role key: RLS mengunci semua tabel dari kunci anon.
const supabaseServiceKey = bersihkanEnv(process.env.SUPABASE_SERVICE_ROLE_KEY);

/**
 * Daftar masalah konfigurasi Supabase (hanya NAMA variabel, tidak pernah nilainya),
 * dipakai untuk pesan error yang membantu admin memperbaiki env di hosting.
 */
export function masalahKonfigurasiSupabase() {
  const masalah = [];
  if (!useSupabase) masalah.push('USE_SUPABASE belum bernilai true');
  if (!supabaseUrl) masalah.push('NEXT_PUBLIC_SUPABASE_URL kosong');
  else if (!supabaseUrl.startsWith('http')) masalah.push('NEXT_PUBLIC_SUPABASE_URL harus diawali https://');
  if (!supabaseServiceKey) masalah.push('SUPABASE_SERVICE_ROLE_KEY kosong');
  else if (supabaseServiceKey.startsWith('sb_publishable_')) masalah.push('SUPABASE_SERVICE_ROLE_KEY berisi kunci publishable, gunakan kunci sb_secret_ / service_role');
  else if (supabaseServiceKey.length <= 20) masalah.push('SUPABASE_SERVICE_ROLE_KEY terlalu pendek');
  return masalah;
}

export const isSupabaseConfigured = () => {
  if (!useSupabase) return false;
  return Boolean(
    supabaseUrl && 
    supabaseUrl.startsWith('http') && 
    supabaseServiceKey &&
    supabaseServiceKey.length > 20
  );
};

/**
 * Mode Supabase aktif bila USE_SUPABASE=true dan kredensial lengkap.
 *
 * Catatan: dulu fungsi ini memakai "circuit breaker" yang diam-diam beralih ke
 * database lokal in-memory jika Supabase lambat/offline. Itu berbahaya di produksi
 * karena transaksi bisa tersimpan di memori lalu hilang. Sekarang, bila mode
 * Supabase aktif, semua request selalu ke Supabase; jika gagal, API mengembalikan
 * error (database lokal dinonaktifkan di lib/db.js).
 */
export async function isSupabaseAvailable() {
  if (!useSupabase) return false;
  if (!isSupabaseConfigured()) {
    console.error('[Supabase] USE_SUPABASE=true tetapi NEXT_PUBLIC_SUPABASE_URL / SUPABASE_SERVICE_ROLE_KEY belum diisi.');
    return false;
  }
  return true;
}

export const supabaseAdmin = (useSupabase && isSupabaseConfigured())
  ? createClient(supabaseUrl, supabaseServiceKey, {
      auth: { persistSession: false }
    })
  : null;
