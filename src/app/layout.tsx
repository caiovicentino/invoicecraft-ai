import type { Metadata } from 'next'
import './globals.css'

export const metadata: Metadata = {
  title: 'InvoiceCraft AI - Create Professional Invoices in Seconds',
  description: 'AI-powered invoice generator for freelancers and small businesses. Create beautiful, professional invoices instantly.',
  keywords: 'invoice generator, AI invoice, freelancer invoice, billing, receipt generator',
}

export default function RootLayout({
  children,
}: {
  children: React.ReactNode
}) {
  return (
    <html lang="en">
      <body className="min-h-screen bg-gradient-to-br from-slate-50 to-blue-50">
        {children}
      </body>
    </html>
  )
}
