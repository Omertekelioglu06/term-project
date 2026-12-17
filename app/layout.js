import Link from "next/link";
import { logoutAction } from "@/lib/auth-actions";
import { migrateOnStart } from "@/lib/db.js";
import "./globals.css";

export const dynamic = "force-dynamic";

export const metadata = {
  title: { default: "Takip", template: "%s · Takip" },
  description: "Gereksinim, sprint ve test takibi",
};

export default async function RootLayout({ children }) {
  await migrateOnStart();
  return (
    <html lang="tr">
      <body>
        <header className="topbar">
          <Link className="brand" href="/projects">
            Takip
          </Link>
          <nav className="cluster">
            <Link href="/projects">Projeler</Link>
            <form action={logoutAction}>
              <button className="secondary" type="submit">Çıkış</button>
            </form>
          </nav>
        </header>
        <main className="shell">{children}</main>
      </body>
    </html>
  );
}
