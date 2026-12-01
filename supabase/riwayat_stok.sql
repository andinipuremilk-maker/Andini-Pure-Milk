-- ============================================================================
-- Riwayat & Mutasi Stok — Andini Pure Milk
-- Jalankan sekali di Supabase → SQL Editor (aman dijalankan ulang).
--
-- Menyediakan:
--   1. Tabel riwayat_stok  : catatan setiap perubahan stok manual
--                            (stok awal, barang masuk, koreksi stok).
--   2. Fungsi mutasi_stok  : mengubah stok produk + mencatat riwayatnya dalam
--                            SATU transaksi database (baris produk dikunci,
--                            aman bila dua admin mengubah bersamaan).
-- Penjualan kasir tetap tercatat di tabel transaksi (tidak masuk tabel ini).
-- ============================================================================

CREATE TABLE IF NOT EXISTS public.riwayat_stok (
  id            UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  produk_id     UUID NOT NULL REFERENCES public.produk(id) ON DELETE CASCADE,
  tipe          TEXT NOT NULL CHECK (tipe IN ('awal', 'masuk', 'koreksi')),
  jumlah        INT  NOT NULL,            -- perubahan (+ bertambah, - berkurang)
  stok_sebelum  INT  NOT NULL,
  stok_sesudah  INT  NOT NULL,
  keterangan    TEXT,
  pj            TEXT,                     -- penanggung jawab (nama admin)
  created_at    TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS riwayat_stok_produk_idx
  ON public.riwayat_stok (produk_id, created_at DESC);

-- Dikunci RLS tanpa policy: hanya bisa diakses lewat service role (server).
ALTER TABLE public.riwayat_stok ENABLE ROW LEVEL SECURITY;

-- p_tipe  : 'masuk'   -> p_nilai = jumlah barang masuk (> 0), stok bertambah
--           'koreksi' -> p_nilai = stok fisik sebenarnya (>= 0), stok diganti
--           'awal'    -> p_nilai = stok awal produk baru (>= 0), stok diganti
CREATE OR REPLACE FUNCTION public.mutasi_stok(
  p_produk_id  UUID,
  p_tipe       TEXT,
  p_nilai      INT,
  p_keterangan TEXT,
  p_pj         TEXT
)
RETURNS public.riwayat_stok
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_sebelum INT;
  v_sesudah INT;
  v_baris   public.riwayat_stok;
BEGIN
  IF p_tipe NOT IN ('awal', 'masuk', 'koreksi') THEN
    RAISE EXCEPTION 'TIPE_TIDAK_VALID';
  END IF;
  IF p_nilai IS NULL OR p_nilai < 0 OR (p_tipe = 'masuk' AND p_nilai = 0) THEN
    RAISE EXCEPTION 'NILAI_TIDAK_VALID';
  END IF;

  SELECT COALESCE(stok, 0) INTO v_sebelum
    FROM public.produk WHERE id = p_produk_id
    FOR UPDATE;
  IF NOT FOUND THEN
    RAISE EXCEPTION 'PRODUK_TIDAK_DITEMUKAN';
  END IF;

  v_sesudah := CASE WHEN p_tipe = 'masuk' THEN v_sebelum + p_nilai ELSE p_nilai END;

  UPDATE public.produk SET stok = v_sesudah WHERE id = p_produk_id;

  INSERT INTO public.riwayat_stok (produk_id, tipe, jumlah, stok_sebelum, stok_sesudah, keterangan, pj)
  VALUES (p_produk_id, p_tipe, v_sesudah - v_sebelum, v_sebelum, v_sesudah,
          NULLIF(btrim(p_keterangan), ''), NULLIF(btrim(p_pj), ''))
  RETURNING * INTO v_baris;

  RETURN v_baris;
END;
$$;

REVOKE ALL ON FUNCTION public.mutasi_stok(UUID, TEXT, INT, TEXT, TEXT) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.mutasi_stok(UUID, TEXT, INT, TEXT, TEXT) TO service_role;
