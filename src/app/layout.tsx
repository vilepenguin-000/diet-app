import type { Metadata } from "next";
import Link from "next/link";
import "./globals.css";

export const metadata: Metadata = {
  title: "Diet Tracker",
  description: "Track calories and macros with a searchable food database.",
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="en">
      <body className="min-h-screen">
        <header className="sticky top-0 z-30 border-b border-slate-200 bg-white/80 backdrop-blur">
          <div className="mx-auto flex max-w-3xl items-center justify-between px-4 py-3">
            <Link
              href="/"
              className="text-base font-semibold tracking-tight text-slate-900"
            >
              Diet Tracker
            </Link>
            <nav className="flex items-center gap-4 text-sm text-slate-600">
              <Link href="/history" className="hover:text-slate-900">
                History
              </Link>
              <Link href="/settings" className="hover:text-slate-900">
                Settings
              </Link>
            </nav>
          </div>
        </header>
        <main className="mx-auto max-w-3xl px-4 py-5 sm:py-8">{children}</main>
      </body>
    </html>
  );
}
