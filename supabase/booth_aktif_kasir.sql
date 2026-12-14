-- Penanggung jawab booth otomatis dari kasir yang sedang bertugas.
-- Kolom diisi saat kasir memilih booth di aplikasi, dikosongkan saat kasir logout.
ALTER TABLE public.users ADD COLUMN IF NOT EXISTS booth_aktif TEXT;
