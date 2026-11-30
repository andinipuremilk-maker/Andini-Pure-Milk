-- ============================================================================
-- Batas percobaan login gagal per IP — Andini Pure Milk
-- Jalankan sekali di Supabase → SQL Editor (aman dijalankan ulang).
--
-- Tujuan: hitungan login gagal per IP disimpan di database, bukan di memori
-- server, sehingga berlaku konsisten di semua instance Vercel.
-- Jika tabel/fungsi ini belum dibuat, aplikasi tetap berjalan dan memakai
-- hitungan di memori server (seperti sebelumnya).
-- ============================================================================

CREATE TABLE IF NOT EXISTS public.login_gagal_ip (
  ip        TEXT PRIMARY KEY,
  jumlah    INT NOT NULL DEFAULT 0,
  reset_at  TIMESTAMPTZ NOT NULL
);

-- Dikunci RLS tanpa policy: hanya bisa diakses lewat service role (server).
ALTER TABLE public.login_gagal_ip ENABLE ROW LEVEL SECURITY;

-- Tambah 1 hitungan gagal secara atomik. Jendela waktu direset bila sudah lewat.
-- Mengembalikan jumlah gagal saat ini untuk IP tersebut.
CREATE OR REPLACE FUNCTION public.catat_gagal_login_ip(p_ip TEXT, p_jendela_detik INT)
RETURNS INT
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_jumlah INT;
BEGIN
  INSERT INTO public.login_gagal_ip AS t (ip, jumlah, reset_at)
  VALUES (p_ip, 1, now() + make_interval(secs => p_jendela_detik))
  ON CONFLICT (ip) DO UPDATE
    SET jumlah   = CASE WHEN t.reset_at < now() THEN 1 ELSE t.jumlah + 1 END,
        reset_at = CASE WHEN t.reset_at < now()
                        THEN now() + make_interval(secs => p_jendela_detik)
                        ELSE t.reset_at END
  RETURNING jumlah INTO v_jumlah;

  -- Bersih-bersih ringan: hapus catatan yang sudah kedaluwarsa > 1 hari.
  DELETE FROM public.login_gagal_ip WHERE reset_at < now() - INTERVAL '1 day';

  RETURN v_jumlah;
END;
$$;

REVOKE ALL ON FUNCTION public.catat_gagal_login_ip(TEXT, INT) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.catat_gagal_login_ip(TEXT, INT) TO service_role;
