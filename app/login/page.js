import { BrandLogo } from "@/components/brand-logo";
import { LoginForm } from "@/components/login-form";

export const metadata = { title: "Giriş" };

export default function LoginPage() {
  return (
    <div className="gate">
      <div className="gate-glow" />
      <div className="gate-grid" />
      <div className="gate-layout">
        <section className="gate-copy">
          <p className="eyebrow">CENG413 · proje takip sistemi</p>
          <h1 className="gate-brand"><BrandLogo /> Takip</h1>
          <p>Gereksinim, sprint ve test aynı panoda. Kapıdan sonrası kayıtların durduğu yer.</p>
          <ul className="gate-pills">
            <li>Gereksinim</li>
            <li>Sprint</li>
            <li>Test</li>
          </ul>
        </section>
        <LoginForm />
      </div>
    </div>
  );
}
