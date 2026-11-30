import { Fraunces, Plus_Jakarta_Sans } from 'next/font/google';
import './globals.css';

// Font di-host sendiri oleh Next.js (tanpa request ke Google saat runtime, tanpa layout shift).
const fontDisplay = Fraunces({
  subsets: ['latin'],
  weight: ['600', '700'],
  display: 'swap',
  variable: '--font-fraunces',
});
const fontBody = Plus_Jakarta_Sans({
  subsets: ['latin'],
  weight: ['400', '500', '600', '700', '800'],
  display: 'swap',
  variable: '--font-jakarta',
});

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
    <html lang="id" className={`${fontDisplay.variable} ${fontBody.variable}`}>
      <body>{children}</body>
    </html>
  );
}
