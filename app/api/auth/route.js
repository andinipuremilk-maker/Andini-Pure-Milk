import { NextResponse } from 'next/server';
import { cookies } from 'next/headers';
import { supabaseAdmin, isSupabaseAvailable, masalahKonfigurasiSupabase } from '../../../lib/supabase';
import { db, isLocalDbEnabled } from '../../../lib/db';
import { hashPassword, isHashed, verifyPassword } from '../../../lib/password';
import {
  SESSION_COOKIE,
  createSessionToken,
  verifySessionToken,
  sessionCookieOptions
} from '../../../lib/session';

// Penguncian akun: 5 kali salah password => terkunci 15 menit (mencegah tebak password).
// Disimpan di data user agar berlaku di semua instance server (Vercel).
const MAKS_GAGAL = 5;
const LAMA_KUNCI_MS = 15 * 60 * 1000;

function pesanTerkunci(user) {
  const sampai = user?.terkunci_sampai ? new Date(user.terkunci_sampai).getTime() : 0;
  if (sampai <= Date.now()) return null;
  const menit = Math.ceil((sampai - Date.now()) / 60000);
  return `Akun terkunci karena terlalu banyak percobaan gagal. Coba lagi dalam ${menit} menit.`;
}

// Batas percobaan gagal per IP (mencegah satu sumber mengunci banyak akun sekaligus).
// Catatan: disimpan di memori instance, jadi berlaku per instance server (best-effort).
const MAKS_GAGAL_IP = 20;
const JENDELA_IP_MS = 15 * 60 * 1000;
const gagalPerIp = new Map();

function ipTerkunci(ip) {
  const r = gagalPerIp.get(ip);
  if (!r) return false;
  if (Date.now() > r.reset) {
    gagalPerIp.delete(ip);
    return false;
  }
  return r.count >= MAKS_GAGAL_IP;
}

function catatGagalIp(ip) {
  const now = Date.now();
  const r = gagalPerIp.get(ip);
  if (!r || now > r.reset) gagalPerIp.set(ip, { count: 1, reset: now + JENDELA_IP_MS });
  else r.count++;
}

function ambilIp(req) {
  return (req.headers.get('x-forwarded-for') || '').split(',')[0].trim() || 'unknown';
}

// Hitung percobaan gagal; mengembalikan kolom yang perlu disimpan
function catatGagal(user) {
  const gagal = (Number(user.gagal_login) || 0) + 1;
  return gagal >= MAKS_GAGAL
    ? { gagal_login: 0, terkunci_sampai: new Date(Date.now() + LAMA_KUNCI_MS).toISOString() }
    : { gagal_login: gagal, terkunci_sampai: null };
}

// Validasi akun (role, status aktif) lalu buat cookie sesi
async function finishLogin(user, role) {
  if (user.role !== role) {
    return NextResponse.json({
      error: `Akses ditolak. Akun Anda terdaftar sebagai ${user.role?.toUpperCase()}, bukan ${role?.toUpperCase()}.`
    }, { status: 403 });
  }
  if (user.is_active === false) {
    return NextResponse.json({ error: 'Akun Anda tidak aktif.' }, { status: 403 });
  }

  let token;
  try {
    token = await createSessionToken(user);
  } catch (err) {
    console.error('[Auth] Gagal membuat sesi:', err.message);
    return NextResponse.json({ error: 'Server belum dikonfigurasi (SESSION_SECRET). Hubungi admin.' }, { status: 500 });
  }

  const { password: _, ...safeUser } = user;
  const res = NextResponse.json(safeUser);
  res.cookies.set(SESSION_COOKIE, token, sessionCookieOptions());
  return res;
}

// POST: Login
export async function POST(req) {
  try {
    const { username, password, role } = await req.json();
    const cleanUsername = username?.trim().toLowerCase();
    const ip = ambilIp(req);
    if (ipTerkunci(ip)) {
      return NextResponse.json({ error: 'Terlalu banyak percobaan login dari perangkat ini. Coba lagi beberapa menit lagi.' }, { status: 429 });
    }

    if (!cleanUsername || !password || !role) {
      return NextResponse.json({ error: 'Username, password, dan role wajib diisi.' }, { status: 400 });
    }

    // 1. Supabase (mode produksi)
    if (await isSupabaseAvailable() && supabaseAdmin) {
      const { data: user, error } = await supabaseAdmin
        .from('users')
        .select('*')
        .ilike('username', cleanUsername)
        .maybeSingle();

      if (error) {
        console.error('Supabase Auth Error:', error);
        return NextResponse.json({ error: 'Database tidak dapat dihubungi. Coba lagi.' }, { status: 503 });
      }
      const terkunci = pesanTerkunci(user);
      if (terkunci) return NextResponse.json({ error: terkunci }, { status: 429 });
      if (!user || !verifyPassword(password, user.password)) {
        catatGagalIp(ip);
        if (user) await supabaseAdmin.from('users').update(catatGagal(user)).eq('id', user.id);
        return NextResponse.json({ error: 'Username atau password salah.' }, { status: 401 });
      }

      // Reset hitungan gagal + upgrade otomatis password lama (polos) menjadi hash
      const reset = { gagal_login: 0, terkunci_sampai: null };
      if (!isHashed(user.password)) reset.password = hashPassword(password);
      if (user.gagal_login || user.terkunci_sampai || reset.password) {
        await supabaseAdmin.from('users').update(reset).eq('id', user.id);
      }
      return finishLogin(user, role);
    }

    // 2. Database lokal in-memory (mode pengembangan)
    if (!isLocalDbEnabled) {
      const masalah = masalahKonfigurasiSupabase();
      console.error('[Auth] Konfigurasi Supabase bermasalah:', masalah.join('; '));
      return NextResponse.json({
        error: `Database tidak tersedia. Periksa konfigurasi Supabase${masalah.length ? ': ' + masalah.join('; ') : ''}. Setelah env diubah, lakukan Redeploy.`,
      }, { status: 503 });
    }
    if (!db.users) db.users = [];

    const user = db.users.find(u => u.username?.toLowerCase() === cleanUsername);
    const terkunci = pesanTerkunci(user);
    if (terkunci) return NextResponse.json({ error: terkunci }, { status: 429 });
    if (!user || !verifyPassword(password, user.password)) {
      catatGagalIp(ip);
      if (user) Object.assign(user, catatGagal(user));
      return NextResponse.json({ error: 'Username atau password salah.' }, { status: 401 });
    }
    Object.assign(user, { gagal_login: 0, terkunci_sampai: null });
    if (!isHashed(user.password)) user.password = hashPassword(password);

    return finishLogin(user, role);
  } catch (err) {
    console.error('Auth POST error:', err);
    return NextResponse.json({ error: 'Terjadi kesalahan saat login.' }, { status: 500 });
  }
}

// GET: Cek sesi aktif
export async function GET() {
  const cookieStore = await cookies();
  const session = await verifySessionToken(cookieStore.get(SESSION_COOKIE)?.value);
  if (!session) {
    return NextResponse.json({ error: 'Sesi tidak valid atau telah berakhir.' }, { status: 401 });
  }
  return NextResponse.json(session);
}

// DELETE: Logout (hapus cookie sesi)
export async function DELETE() {
  const res = NextResponse.json({ success: true });
  res.cookies.set(SESSION_COOKIE, '', { ...sessionCookieOptions(), maxAge: 0 });
  return res;
}

export async function PUT() {
  return NextResponse.json(
    { error: 'Pendaftaran publik dinonaktifkan. Pembuatan dan pengelolaan akun hanya dapat dilakukan melalui Panel Admin.' },
    { status: 403 }
  );
}
