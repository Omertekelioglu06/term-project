import { BrandLogo } from "@/components/brand-logo";
import { LoginForm } from "@/components/login-form";

export const metadata = { title: "Sign in" };

export default function LoginPage() {
  return (
    <div className="gate">
      <div className="gate-glow" />
      <div className="gate-grid" />
      <div className="gate-layout">
        <section className="gate-copy">
          <p className="eyebrow">CENG413 · project tracking system</p>
          <h1 className="gate-brand"><BrandLogo /> Takip</h1>
          <p>Requirements, sprints, and tests stay on one board.</p>
          <ul className="gate-pills">
            <li>Requirement</li>
            <li>Sprint</li>
            <li>Test</li>
          </ul>
        </section>
        <LoginForm />
      </div>
    </div>
  );
}
