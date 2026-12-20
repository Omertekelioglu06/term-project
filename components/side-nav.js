"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";

function projectIdFrom(pathname) {
  const match = pathname.match(/^\/projects\/([0-9a-f-]{36})/i);
  return match ? match[1] : null;
}

export function SideNav() {
  const pathname = usePathname() || "";
  const projectId = projectIdFrom(pathname);
  const [tree, setTree] = useState(null);
  const requirementMatch = pathname.match(/\/requirements\/([0-9a-f-]{36})/i);
  const scenarioMatch = pathname.match(/\/scenarios\/([0-9a-f-]{36})/i);
  const openRequirements = pathname.includes("/requirements") || pathname.includes("/scenarios") || pathname.includes("/tests");
  const openRequirementId = requirementMatch?.[1]
    || tree?.requirements?.find((requirement) => requirement.tests.some((test) => test.id === scenarioMatch?.[1]))?.id
    || null;

  useEffect(() => {
    if (!projectId) {
      setTree(null);
      return undefined;
    }
    let cancelled = false;
    fetch(`/api/projects/${projectId}/nav`)
      .then((response) => (response.ok ? response.json() : null))
      .then((payload) => {
        if (!cancelled) setTree(payload);
      })
      .catch(() => {
        if (!cancelled) setTree(null);
      });
    return () => {
      cancelled = true;
    };
  }, [projectId, pathname]);

  return (
    <nav className="side-nav" aria-label="Project tree">
      <Link href="/projects" className={pathname === "/projects" || pathname === "/projects/new" ? "active" : undefined}>Projects</Link>
      {projectId ? (
        <>
          <Link href={`/projects/${projectId}`} className={pathname === `/projects/${projectId}` ? "active" : undefined}>
            {tree?.project?.name || "Project"}
          </Link>
          <Link href={`/projects/${projectId}#epics`}>Epics</Link>
          {tree?.epics?.map((epic) => (
            <Link className="side-child" key={epic.id} href={`/projects/${projectId}/requirements?epic=${epic.id}`}>{epic.title}</Link>
          ))}
          <Link href={`/projects/${projectId}/requirements`} className={openRequirements ? "active" : undefined}>Requirements</Link>
          {openRequirements ? tree?.requirements?.map((requirement) => (
            <div className="side-branch" key={requirement.id}>
              <Link
                className="side-child"
                href={`/projects/${projectId}/requirements/${requirement.id}`}
              >
                {requirement.title}
              </Link>
              {openRequirementId === requirement.id
                ? requirement.tests.map((test) => (
                    <Link className="side-leaf" key={test.id} href={`/projects/${projectId}/scenarios/${test.id}`}>{test.title}</Link>
                  ))
                : null}
            </div>
          )) : null}
          <Link href={`/projects/${projectId}/tests`} className={pathname.includes("/tests") ? "active" : undefined}>Tests</Link>
          <Link href={`/projects/${projectId}/sprints`} className={pathname.includes("/sprints") ? "active" : undefined}>Sprints</Link>
          {pathname.includes("/sprints") ? tree?.sprints?.map((sprint) => (
            <Link className="side-child" key={sprint.id} href={`/projects/${projectId}/sprints/${sprint.id}`}>{sprint.name}</Link>
          )) : null}
        </>
      ) : null}
    </nav>
  );
}
