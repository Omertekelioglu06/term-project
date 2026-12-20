"use client";

import { usePathname } from "next/navigation";
import { AssistantBar } from "@/components/assistant-bar";
import { HistoryButtons } from "@/components/history-buttons";
import { SearchBar } from "@/components/search-bar";

export function WorkspaceChrome() {
  const pathname = usePathname() || "";
  if (pathname === "/login") return null;
  return (
    <>
      <div className="workspace-bar">
        <HistoryButtons />
        <SearchBar />
      </div>
      <AssistantBar />
    </>
  );
}
