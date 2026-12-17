import Link from "next/link";

export default function NotFound() {
  return (
    <div className="panel">
      <h1>Kayıt bulunamadı</h1>
      <p className="lede">İstenen proje veya epic yok.</p>
      <Link className="button" href="/projects">
        Projelere dön
      </Link>
    </div>
  );
}
