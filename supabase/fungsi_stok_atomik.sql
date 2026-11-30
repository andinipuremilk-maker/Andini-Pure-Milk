-- ============================================================================
-- Perubahan stok ATOMIK untuk Andini Pure Milk POS
--
-- Jalankan file ini SEKALI di Supabase Dashboard -> SQL Editor, SEBELUM
-- men-deploy kode yang memanggil fungsi ini (app/api/transaksi/route.js).
--
-- Fungsi ini menambah dan mengurangi stok dalam satu transaksi database.
-- Bila salah satu produk stoknya tidak cukup, SEMUA perubahan dibatalkan.
-- Dengan begitu dua kasir yang menjual stok terakhir bersamaan tidak bisa
-- sama-sama lolos (baris produk dikunci saat diperbarui).
-- ============================================================================

CREATE OR REPLACE FUNCTION public.sesuaikan_stok(p_tambah jsonb, p_kurang jsonb)
RETURNS void
LANGUAGE plpgsql
AS $$
DECLARE
  it jsonb;
  v_row uuid;
BEGIN
  -- 1. Kembalikan stok (pembatalan / edit transaksi yang sudah selesai)
  FOR it IN SELECT * FROM jsonb_array_elements(COALESCE(p_tambah, '[]'::jsonb)) LOOP
    UPDATE public.produk
       SET stok = COALESCE(stok, 0) + (it->>'qty')::int
     WHERE id = (it->>'produk_id')::uuid;
  END LOOP;

  -- 2. Kurangi stok; gagal bila stok tidak cukup (seluruh fungsi di-rollback)
  FOR it IN SELECT * FROM jsonb_array_elements(COALESCE(p_kurang, '[]'::jsonb)) LOOP
    UPDATE public.produk
       SET stok = COALESCE(stok, 0) - (it->>'qty')::int
     WHERE id = (it->>'produk_id')::uuid
       AND COALESCE(stok, 0) >= (it->>'qty')::int
    RETURNING id INTO v_row;

    IF v_row IS NULL THEN
      RAISE EXCEPTION 'STOK_KURANG:%', it->>'produk_id';
    END IF;
  END LOOP;
END;
$$;
