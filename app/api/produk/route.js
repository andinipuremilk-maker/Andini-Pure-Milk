import { NextResponse } from 'next/server';
import { supabaseAdmin, isSupabaseConfigured, isSupabaseAvailable } from '../../../lib/supabase';
import { db } from '../../../lib/db';
import { getRequestUser } from '../../../lib/session';
import { simpanFotoProduk } from '../../../lib/gambarProduk';

// Catat stok awal produk baru di riwayat stok (best-effort: produk tetap tersimpan
// walau tabel riwayat_stok belum dibuat).
async function catatStokAwal(req, produk, useSupabase) {
  const stok = Number(produk?.stok) || 0;
  const baris = {
    produk_id: produk.id,
    tipe: 'awal',
    jumlah: stok,
    stok_sebelum: 0,
    stok_sesudah: stok,
    keterangan: 'Stok awal produk baru',
    pj: getRequestUser(req)?.nama || null,
  };
  if (useSupabase) {
    const { error } = await supabaseAdmin.from('riwayat_stok').insert(baris);
    if (error) console.warn('[Produk] Riwayat stok awal tidak tercatat:', error.message);
    return;
  }
  if (!db.riwayatStok) db.riwayatStok = [];
  db.riwayatStok.unshift({ id: `rs${Date.now()}`, created_at: new Date().toISOString(), ...baris });
}

export async function GET(req) {
  const { searchParams } = new URL(req.url);
  const includeArchived = searchParams.get('include_archived');

  if (await isSupabaseAvailable() && supabaseAdmin) {
    try {
      let query = supabaseAdmin
        .from('produk')
        .select('*')
        .order('created_at', { ascending: false });

      if (includeArchived !== 'true') {
        query = query.eq('is_active', true);
      }

      const { data, error } = await query;
      if (!error && data) {
        return NextResponse.json(data);
      }
    } catch (err) {
      console.error('Supabase GET produk error:', err);
    }
  }

  // Fallback
  if (!db.produk) db.produk = [];
  if (includeArchived === 'true') {
    return NextResponse.json(db.produk);
  }
  const activeProduk = db.produk.filter(p => p.is_active !== false);
  return NextResponse.json(activeProduk);
}

export async function POST(req) {
  const data = await req.json();

  if (await isSupabaseAvailable() && supabaseAdmin) {
    let imageUrl;
    try {
      imageUrl = await simpanFotoProduk(data.image_url);
    } catch (err) {
      return NextResponse.json({ error: err.message }, { status: 400 });
    }
    try {
      const payload = {
        nama: data.nama,
        sku: data.sku,
        harga_jual: Number(data.harga_jual) || 0,
        harga_modal: Number(data.harga_modal) || 0,
        stok: Number(data.stok) || 0,
        kategori_id: data.kategori_id || null,
        image_url: imageUrl || null,
        variants: data.variants || [],
        is_active: true
      };

      const { data: newProd, error } = await supabaseAdmin
        .from('produk')
        .insert(payload)
        .select()
        .single();

      if (!error && newProd) {
        await catatStokAwal(req, newProd, true);
        return NextResponse.json(newProd);
      }
      return NextResponse.json({ error: error?.message || 'Gagal menambahkan produk' }, { status: 400 });
    } catch (err) {
      console.error('Supabase POST produk error:', err);
    }
  }

  // Fallback
  if (!db.produk) db.produk = [];
  const newProduk = {
    id: `p${Date.now()}`,
    is_active: true,
    ...data
  };
  db.produk.push(newProduk);
  await catatStokAwal(req, newProduk, false);
  return NextResponse.json(newProduk);
}

export async function PUT(req) {
  const data = await req.json();

  if (await isSupabaseAvailable() && supabaseAdmin) {
    try {
      const payload = { ...data };
      delete payload.id; // jangan update id
      delete payload.has_variants; // bukan kolom database (turunan dari variants)
      delete payload.stok; // stok hanya diubah lewat /api/stok (Barang Masuk / Koreksi) agar tercatat di riwayat
      if ('image_url' in payload) {
        try {
          payload.image_url = await simpanFotoProduk(payload.image_url);
        } catch (err) {
          return NextResponse.json({ error: err.message }, { status: 400 });
        }
      }

      const { data: updated, error } = await supabaseAdmin
        .from('produk')
        .update(payload)
        .eq('id', data.id)
        .select()
        .single();

      if (!error && updated) {
        return NextResponse.json(updated);
      }
      return NextResponse.json({ error: error?.message || 'Gagal memperbarui produk' }, { status: 400 });
    } catch (err) {
      console.error('Supabase PUT produk error:', err);
    }
  }

  // Fallback
  const index = db.produk.findIndex(p => p.id === data.id);
  if (index !== -1) {
    const { stok: _stok, ...perubahan } = data; // stok hanya lewat /api/stok
    db.produk[index] = { ...db.produk[index], ...perubahan };
    return NextResponse.json(db.produk[index]);
  }
  return NextResponse.json({ error: 'Not found' }, { status: 404 });
}

export async function DELETE(req) {
  const { searchParams } = new URL(req.url);
  const id = searchParams.get('id');

  if (await isSupabaseAvailable() && supabaseAdmin) {
    try {
      const { error } = await supabaseAdmin
        .from('produk')
        .delete()
        .eq('id', id);

      if (!error) {
        return NextResponse.json({ success: true });
      }
      return NextResponse.json({ error: error.message }, { status: 400 });
    } catch (err) {
      console.error('Supabase DELETE produk error:', err);
    }
  }

  // Fallback
  const index = db.produk.findIndex(p => p.id === id);
  if (index !== -1) {
    db.produk.splice(index, 1);
    return NextResponse.json({ success: true });
  }
  return NextResponse.json({ error: 'Not found' }, { status: 404 });
}
