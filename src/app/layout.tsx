import type { Metadata } from "next"
import { Geist } from "next/font/google"
import "./globals.css"

const geist = Geist({ subsets: ["latin"], variable: "--font-geist-sans" })

export const metadata: Metadata = {
  title: "GRC Cyber | Gestão de Risco e Conformidade",
  description: "Plataforma GRC de Cibersegurança — ISO 27001, NIS2, QNRCS",
}

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="pt" className={`${geist.variable} h-full antialiased`}>
      <body className="h-full bg-background font-sans">{children}</body>
    </html>
  )
}
