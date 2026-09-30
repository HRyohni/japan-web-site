import type { Metadata } from 'next';
import './globals.css';

export const metadata: Metadata = {
  title: {
    default: 'Hrvatsko-japansko kulturno i gospodarsko društvo',
    template: '%s · HJKGD',
  },
  description:
    'Hrvatsko-japansko kulturno i gospodarsko društvo povezuje Hrvatsku i Japan kroz kulturu, gospodarstvo, znanost i sport. Osnovano 2001. u Zagrebu.',
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="hr">
      <head>
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="" />
        {/*
          Manrope carries the Latin text: its caron and stroke shapes for
          č ć ž đ š are well drawn at every weight, unlike a Japanese family
          where Latin is secondary. Noto Sans JP picks up the Japanese pages.
        */}
        <link
          href="https://fonts.googleapis.com/css2?family=Manrope:wght@400;500;700;800&family=Noto+Sans+JP:wght@400;500;700&display=swap"
          rel="stylesheet"
        />
      </head>
      <body>{children}</body>
    </html>
  );
}
