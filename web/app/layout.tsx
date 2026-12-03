import type { Metadata } from 'next'
import { Geist_Mono, Inter } from 'next/font/google'
import './globals.css'

const inter = Inter({
  subsets: ['latin'],
  variable: '--font-inter',
  display: 'swap',
})

const geistMono = Geist_Mono({
  subsets: ['latin'],
  variable: '--font-geist-mono',
  display: 'swap',
})

export const metadata: Metadata = {
  title: 'mstack & mstack-hub — Your Company’s Internal AI App Store',
  description:
    'mstack is a single-tenant Rust MCP & Next.js stack (~5 MB RAM, OAuth 2.1, Zero PII). mstack-hub turns internal MCP services, web apps, and external SaaS into one governed AI App Store.',
  openGraph: {
    title: 'mstack & mstack-hub — Your Company’s Internal AI App Store',
    description:
      'Single-tenant Rust MCP services (~5 MB RAM), Better Auth OAuth 2.1, Next.js web apps, and one internal AI App Store for humans and agents.',
    type: 'website',
  },
}

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode
}>) {
  return (
    <html
      lang="en"
      className={`dark h-full antialiased ${inter.variable} ${geistMono.variable}`}
    >
      <body className="min-h-full bg-background text-foreground selection:bg-foreground selection:text-background">
        {children}
      </body>
    </html>
  )
}
