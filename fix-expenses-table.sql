-- Menambahkan kolom description ke dalam tabel expenses jika belum ada
ALTER TABLE public.expenses ADD COLUMN IF NOT EXISTS description text;

-- Memaksa Supabase (PostgREST) untuk memuat ulang cache schema
-- Ini penting agar API segera mendeteksi kolom baru tanpa perlu menunggu
NOTIFY pgrst, 'reload schema';
