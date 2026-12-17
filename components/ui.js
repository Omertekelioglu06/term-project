import Link from "next/link";
import { priorityLabel } from "@/lib/validation";

export function PageHeader({ eyebrow, title, lede, actions }) {
  return (
    <header className="page-header">
      <div>
        {eyebrow ? <p className="eyebrow">{eyebrow}</p> : null}
        <h1>{title}</h1>
        {lede ? <p className="lede">{lede}</p> : null}
      </div>
      {actions ? <div className="cluster">{actions}</div> : null}
    </header>
  );
}

export function DbAlert({ message }) {
  return (
    <div className="alert" role="alert">
      <strong>Veritabanı kullanılamıyor.</strong>
      <p>{message}</p>
      <p>Kayıt yokmuş gibi davranılmaz. Hazırlık adımları README dosyasındadır.</p>
    </div>
  );
}

export function PriorityBadge({ priority }) {
  return <span className={`badge priority-${priority}`}>{priorityLabel(priority)}</span>;
}

export function formatWhen(value) {
  if (!value) return "";
  return new Intl.DateTimeFormat("tr-TR", {
    dateStyle: "medium",
    timeStyle: "short",
  }).format(new Date(value));
}

export function ViewTabs({ view, path = "/projects", queryKey = "view", label = "Proje görünümü" }) {
  function href(value) {
    if (queryKey === "view" && value === "active") return path;
    return `${path}?${queryKey}=${value}`;
  }
  const tabs = [
    ["active", "Aktif", href("active")],
    ["archived", "Arşiv", href("archived")],
    ["all", "Tümü", href("all")],
  ];
  return (
    <nav className="tabs" aria-label={label}>
      {tabs.map(([key, label, href]) => (
        <Link key={key} href={href} className={view === key ? "tab active" : "tab"}>
          {label}
        </Link>
      ))}
    </nav>
  );
}
