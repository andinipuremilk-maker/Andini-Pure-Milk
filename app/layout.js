import './globals.css';

export const metadata = {
  title: 'Andini Pure Milk — Point of Sale',
  description: 'Sistem Operasional Kasir & Manajemen UMKM Susu Murni Andini',
  applicationName: 'Andini POS',
  // iOS Safari: tampil layar penuh saat dibuka dari "Tambah ke Layar Utama"
  appleWebApp: {
    capable: true,
    title: 'Andini POS',
    statusBarStyle: 'default'
  },
};

export const viewport = {
  width: 'device-width',
  initialScale: 1,
  maximumScale: 5,
  viewportFit: 'cover',
  themeColor: '#542a16',
};

export default function RootLayout({ children }) {
  return (
    <html lang="id">
      <head>
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="anonymous" />
        <link
          rel="stylesheet"
          href="https://fonts.googleapis.com/css2?family=Fraunces:opsz,wght@9..144,600;9..144,700&family=Plus+Jakarta+Sans:wght@400;500;600;700;800&display=swap"
        />
      </head>
      <body>{children}</body>
    </html>
  );
}
