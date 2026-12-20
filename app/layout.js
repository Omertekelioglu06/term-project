import Link from "next/link";
import { Urbanist } from "next/font/google";
import { BrandLogo } from "@/components/brand-logo";
import { GuideBox } from "@/components/guide-box";
import { SideNav } from "@/components/side-nav";
import { WorkspaceChrome } from "@/components/workspace-chrome";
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
  description: "Requirement, sprint, and test tracking",
};

export default async function RootLayout({ children }) {
  await migrateOnStart();
  return (
    <html lang="en">
      <body className={urbanist.className}>
        <div className="app-frame">
          <aside className="sidebar">
            <Link className="brand" href="/projects">
              <BrandLogo />
              Takip
            </Link>
            <SideNav />
            <form action={logoutAction}>
              <button className="secondary" type="submit">Log out</button>
            </form>
          </aside>
          <main className="shell">
            <WorkspaceChrome />
            {children}
          </main>
          <GuideBox />
        </div>
      </body>
    </html>
  );
}
