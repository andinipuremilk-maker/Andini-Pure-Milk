// Daftar sub-menu Laporan Keuangan (dipakai sidebar admin & halaman laporan).
// slug  : nilai ?tab= di URL (/admin/laporan?tab=...)
// tab   : kunci internal halaman laporan
// label : judul halaman; labelMenu: teks ringkas di sidebar
export const LAPORAN_MENU = [
  {
    slug: 'ringkasan',
    tab: 'overview',
    label: 'Ringkasan Umum',
    labelMenu: 'Ringkasan Umum',
    subtitle: 'Omset, transaksi, metode bayar, distribusi penjualan, dan kemitraan dalam satu periode',
  },
  {
    slug: 'laba-rugi',
    tab: 'pnl',
    label: 'Laporan Laba Rugi Detail',
    labelMenu: 'Laba Rugi Detail',
    subtitle: 'Penjualan, harga pokok penjualan (HPP), beban operasional, hingga laba bersih',
  },
  {
    slug: 'produk',
    tab: 'products',
    label: 'Analisis Laba per Produk',
    labelMenu: 'Laba per Produk',
    subtitle: 'Jumlah terjual, omset, modal, dan laba tiap produk',
  },
];

/** Ambil item menu dari nilai ?tab= (default: Ringkasan Umum). */
export function menuLaporanDariSlug(slug) {
  return LAPORAN_MENU.find(m => m.slug === slug) || LAPORAN_MENU[0];
}
