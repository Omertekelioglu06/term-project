import Link from "next/link";

export default function NotFound() {
  return (
    <div className="panel">
      <h1>Record not found</h1>
      <p className="lede">The requested project or epic does not exist.</p>
      <Link className="button" href="/projects">
        Back to projects
      </Link>
    </div>
  );
}
