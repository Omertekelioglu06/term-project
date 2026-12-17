import Link from "next/link";
import "./globals.css";

export const dynamic = "force-dynamic";

export const metadata = {
  title: { default: "Takip", template: "%s · Takip" },
  description: "Gereksinim, sprint ve test takibi",
};

export default function RootLayout({ children }) {
  return (
    <html lang="tr">
      <body>
        <header className="topbar">
          <Link className="brand" href="/projects">
            Takip
          </Link>
          <nav>
            <Link href="/projects">Projeler</Link>
          </nav>
        </header>
        <main className="shell">{children}</main>
      </body>
    </html>
  );
}
