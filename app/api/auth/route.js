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
import { setBoothAktif } from '../../../lib/boothAktif';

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
// Mode Supabase: disimpan di tabel login_gagal_ip (supabase/batas_login_ip.sql) agar
// berlaku di semua instance Vercel. Bila tabel belum dibuat / mode lokal, memakai
// hitungan di memori instance (best-effort).
const MAKS_GAGAL_IP = 20;
const JENDELA_IP_MS = 15 * 60 * 1000;
const gagalPerIp = new Map();
let tabelIpTersedia = true; // dimatikan otomatis bila tabel belum dibuat

async function ipTerkunci(ip) {
  if (supabaseAdmin && tabelIpTersedia) {
    const { data, error } = await supabaseAdmin
      .from('login_gagal_ip')
      .select('jumlah, reset_at')
      .eq('ip', ip)
      .maybeSingle();
    if (!error) {
      if (!data || new Date(data.reset_at).getTime() < Date.now()) return false;
      return data.jumlah >= MAKS_GAGAL_IP;
    }
    tabelIpTersedia = false;
    console.warn('[Auth] Tabel login_gagal_ip belum tersedia, memakai memori server. Jalankan supabase/batas_login_ip.sql.');
  }
  const r = gagalPerIp.get(ip);
  if (!r) return false;
  if (Date.now() > r.reset) {
    gagalPerIp.delete(ip);
    return false;
  }
  return r.count >= MAKS_GAGAL_IP;
}

async function catatGagalIp(ip) {
  if (supabaseAdmin && tabelIpTersedia) {
    const { error } = await supabaseAdmin.rpc('catat_gagal_login_ip', {
      p_ip: ip,
      p_jendela_detik: Math.round(JENDELA_IP_MS / 1000),
    });
    if (!error) return;
    tabelIpTersedia = false;
    console.warn('[Auth] Fungsi catat_gagal_login_ip belum tersedia, memakai memori server.');
  }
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
    if (await ipTerkunci(ip)) {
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
        await catatGagalIp(ip);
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
      await catatGagalIp(ip);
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

// DELETE: Logout (hapus cookie sesi + lepas status bertugas di booth)
export async function DELETE(req) {
  const userId = req.headers.get('x-session-id');
  if (userId) await setBoothAktif(userId, '').catch(() => {});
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
