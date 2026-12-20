"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

function projectIdFrom(pathname) {
  const match = pathname.match(/^\/projects\/([0-9a-f-]{36})/i);
  return match ? match[1] : null;
}

export function SideNav() {
  const pathname = usePathname() || "";
  const projectId = projectIdFrom(pathname);
  const items = projectId
    ? [
        ["Projeler", "/projects"],
        ["Proje", `/projects/${projectId}`],
        ["Epic", `/projects/${projectId}#epics`],
        ["Gereksinim", `/projects/${projectId}/requirements`],
        ["Testler", `/projects/${projectId}/tests`],
        ["Sprint", `/projects/${projectId}/sprints`],
      ]
    : [["Projeler", "/projects"]];

  return (
    <nav className="side-nav" aria-label="Hızlı geçiş">
      <p className="side-label">Proje → epic → gereksinim → test → sprint</p>
      {items.map(([label, href]) => {
        const active = href === "/projects"
          ? pathname === "/projects" || pathname === "/projects/new"
          : href === `/projects/${projectId}` || href.endsWith("#epics")
            ? pathname === `/projects/${projectId}`
            : pathname === href || pathname.startsWith(`${href}/`);
        return (
          <Link key={href} href={href} className={active ? "active" : undefined} aria-current={active ? "page" : undefined}>
            {label}
          </Link>
        );
      })}
    </nav>
  );
}
