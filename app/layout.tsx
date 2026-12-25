import type { Metadata } from "next";
import Link from "next/link";
import "./globals.css";

export const metadata: Metadata = {
  title: "MyAussieRights: visa, work and PR answers for international students",
  description:
    "Plain-English answers about Australian student visas, work rights, Medicare and PR pathways, with links to the official sources.",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en-AU">
      <body className="flex min-h-dvh flex-col">
        <header className="sticky top-0 z-10 border-b border-line bg-ink">
          <div className="mx-auto flex max-w-3xl flex-wrap items-center justify-between gap-x-6 gap-y-2 px-4 py-4">
            <Link href="/" className="text-xl font-bold tracking-tight">
              MyAussieRights
            </Link>
            <nav className="flex gap-5 text-sm text-muted">
              <Link href="/" className="hover:text-text">Ask a question</Link>
              <Link href="/roadmap" className="hover:text-text">PR roadmap</Link>
            </nav>
          </div>
        </header>
        <main className="mx-auto flex w-full max-w-3xl flex-1 flex-col px-4">{children}</main>
        <footer className="border-t border-line px-4 py-5 text-center text-xs leading-relaxed text-muted">
          General information only, not legal or migration advice. This is an independent project, not a government
          website. For advice on your own case, speak to a{" "}
          <a className="underline" href="https://www.mara.gov.au" target="_blank" rel="noreferrer">
            registered migration agent
          </a>
          .
        </footer>
      </body>
    </html>
  );
}
