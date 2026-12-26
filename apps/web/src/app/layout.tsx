import './globals.css';

export const metadata = {
  title: 'Calsiter',
  description: 'Hello World',
  icons: {
    icon: '/logo.png?v=20261224',
    shortcut: '/logo.png?v=20261224',
    apple: '/logo.png?v=20261224',
  },
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  );
}
