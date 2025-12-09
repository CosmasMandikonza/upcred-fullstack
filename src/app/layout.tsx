import type { Metadata } from 'next';
import './globals.css';

export const metadata: Metadata = {
  title: 'Upcred - x402 Reliability & Trust Console',
  description: 'Validate your x402 + Thirdweb + Avalanche Fuji setup, interpret payment errors, and surface agent trust metrics. Built for the x402 hackathon.',
  keywords: ['x402', 'Avalanche', 'Fuji', 'Thirdweb', 'ERC-4337', 'Reap Protocol', 'ERC-8004', 'Web3', 'AI Agents'],
  authors: [{ name: 'Upcred Team' }],
  openGraph: {
    title: 'Upcred - x402 Reliability & Trust Console',
    description: 'Save hours of debugging misconfigured x402 payments on Avalanche Fuji',
    type: 'website',
  },
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="en">
      <body className="min-h-screen bg-upcred-bg antialiased">
        {children}
      </body>
    </html>
  );
}
