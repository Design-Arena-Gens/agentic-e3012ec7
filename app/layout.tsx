import './globals.css'
import type { Metadata } from 'next'

export const metadata: Metadata = {
  title: 'Reel Maker AI Agent',
  description: 'Generate vertical reels with an AI planning agent.'
}

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body>
        <div className="min-h-screen">
          <header className="sticky top-0 z-40 border-b border-white/10 bg-black/40 backdrop-blur supports-[backdrop-filter]:bg-black/20">
            <div className="mx-auto flex max-w-6xl items-center justify-between px-4 py-3">
              <div className="flex items-center gap-2 text-lg font-semibold"><span className="h-6 w-6 rounded bg-brand-600 inline-block" /> Reel Agent</div>
              <a className="text-sm text-white/70 hover:text-white" href="https://agentic-e3012ec7.vercel.app" target="_blank" rel="noreferrer">Live</a>
            </div>
          </header>
          <main className="mx-auto max-w-6xl p-4 sm:p-6 md:p-8">{children}</main>
        </div>
      </body>
    </html>
  )
}
