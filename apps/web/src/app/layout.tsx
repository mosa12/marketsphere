import './globals.css';
import Link from 'next/link';
import { AuthProvider } from '@/lib/auth-context';
import Navbar from '@/components/Navbar';
import Providers from '@/components/Providers';

export const metadata = { title: 'MarketSphere', description: 'Multi-vendor marketplace' };

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body>
        <AuthProvider>
          <Providers>
            <Navbar />
            <main className="max-w-6xl mx-auto px-4 py-8">{children}</main>
            <footer className="text-center text-xs text-slate-400 py-8">© MarketSphere demo</footer>
          </Providers>
        </AuthProvider>
      </body>
    </html>
  );
}