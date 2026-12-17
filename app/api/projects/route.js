import { createProject, listProjects } from "@/lib/projects";
import { jsonError, readJson } from "@/lib/http";
import { normalizeProjectView } from "@/lib/validation";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET(request) {
  try {
    const view = normalizeProjectView(new URL(request.url).searchParams.get("view"));
    const projects = await listProjects(view);
    return Response.json({ projects });
  } catch (error) {
    return jsonError(error);
  }
}

export async function POST(request) {
  try {
    const project = await createProject(await readJson(request));
    return Response.json({ project }, { status: 201 });
  } catch (error) {
    return jsonError(error);
  }
}
