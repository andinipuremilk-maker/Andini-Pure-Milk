import { supabaseAdmin, isSupabaseAvailable } from './supabase';
import { db, isLocalDbEnabled } from './db';

// Penanggung jawab booth = kasir yang sedang bertugas di booth itu.
// Dicatat di kolom users.booth_aktif saat kasir memilih booth, dikosongkan saat logout.

export async function setBoothAktif(userId, booth) {
  if (!userId) return false;
  const nilai = String(booth || '').trim().slice(0, 120) || null;

  if (await isSupabaseAvailable() && supabaseAdmin) {
    const { error } = await supabaseAdmin.from('users').update({ booth_aktif: nilai }).eq('id', userId);
    if (error) {
      console.error('[Booth Aktif] Gagal menyimpan booth kasir:', error.message);
      return false;
    }
    return true;
  }
  if (!isLocalDbEnabled) return false;
  const user = (db.users || []).find(u => String(u.id) === String(userId));
  if (user) user.booth_aktif = nilai;
  return Boolean(user);
}

// { 'Nama Booth': ['Siti', 'Rina'], ... } — hanya akun aktif
export async function petaKasirBertugas() {
  let rows = [];
  if (await isSupabaseAvailable() && supabaseAdmin) {
    const { data, error } = await supabaseAdmin
      .from('users')
      .select('nama, booth_aktif')
      .eq('is_active', true)
      .not('booth_aktif', 'is', null);
    if (error) {
      console.error('[Booth Aktif] Gagal membaca kasir bertugas:', error.message);
      return {};
    }
    rows = data || [];
  } else if (isLocalDbEnabled) {
    rows = (db.users || []).filter(u => u.is_active !== false && u.booth_aktif);
  }

  const peta = {};
  for (const r of rows) {
    (peta[r.booth_aktif] ||= []).push(r.nama || '-');
  }
  return peta;
}
