import Link from "next/link";
import { Urbanist } from "next/font/google";
import { logoutAction } from "@/lib/auth-actions";
import { migrateOnStart } from "@/lib/db.js";
import "./globals.css";

const urbanist = Urbanist({
  subsets: ["latin", "latin-ext"],
  display: "swap",
});

export const dynamic = "force-dynamic";

export const metadata = {
  title: { default: "Takip", template: "%s · Takip" },
  description: "Gereksinim, sprint ve test takibi",
};

export default async function RootLayout({ children }) {
  await migrateOnStart();
  return (
    <html lang="tr">
      <body className={urbanist.className}>
        <div className="app-frame">
          <aside className="sidebar">
            <Link className="brand" href="/projects">
              <span className="brand-mark" aria-hidden="true" />
              Takip
            </Link>
            <nav className="side-nav" aria-label="Ana menü">
              <Link href="/projects">Projeler</Link>
            </nav>
            <form action={logoutAction}>
              <button className="secondary" type="submit">Çıkış</button>
            </form>
          </aside>
          <main className="shell">{children}</main>
        </div>
      </body>
    </html>
  );
}
