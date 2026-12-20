import Link from "next/link";
import { DbAlert, PageHeader } from "@/components/ui";
import { errorBody } from "@/lib/http";
import { searchRecords } from "@/lib/search";

export const metadata = { title: "Search" };

export default async function SearchPage({ searchParams }) {
  const params = await searchParams;
  const query = String(params?.q ?? "").trim();
  let results = [];
  try {
    results = query ? await searchRecords(query) : [];
  } catch (error) {
    return (
      <>
        <PageHeader title="Search" lede="Projects, epics, requirements, tests, and sprints." />
        <DbAlert message={errorBody(error).body.error} />
      </>
    );
  }

  return (
    <>
      <PageHeader title="Search" lede={query ? `Results for “${query}”.` : "Type a name in the search bar."} />
      {query && results.length === 0 ? <p className="empty">No matching records.</p> : null}
      <div className="card-grid">
        {results.map((item) => (
          <Link className="card" key={`${item.kind}-${item.id}`} href={item.href}>
            <p className="eyebrow">{item.kind}</p>
            <h2>{item.title}</h2>
            <p className="meta">{item.detail || "No description."}</p>
          </Link>
        ))}
      </div>
    </>
  );
}
