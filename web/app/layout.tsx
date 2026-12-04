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
  title: 'mstack & mstack-hub — Own Your Company’s AI Software. Keep Full Control.',
  description:
    'Say yes to AI-built internal software without shadow IT or vendor lock-in. Secure, EU-compliant, open-source Rust MCP infrastructure and an Internal AI App Store on your own servers.',
  openGraph: {
    title: 'mstack & mstack-hub — Own Your Company’s AI Software. Keep Full Control.',
    description:
      'Secure, EU-compliant, open-source platform to build, govern, and run internal AI apps on your own servers — built on Rust, Anthropic’s rmcp SDK, Better Auth, and Next.js.',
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
