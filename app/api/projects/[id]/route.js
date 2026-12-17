import { listEpics } from "@/lib/epics";
import { jsonError, readJson } from "@/lib/http";
import { getProject, updateProject } from "@/lib/projects";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET(_request, { params }) {
  try {
    const { id } = await params;
    const project = await getProject(id);
    const epics = await listEpics(id);
    return Response.json({ project, epics });
  } catch (error) {
    return jsonError(error);
  }
}

export async function PATCH(request, { params }) {
  try {
    const { id } = await params;
    const project = await updateProject(id, await readJson(request));
    return Response.json({ project });
  } catch (error) {
    return jsonError(error);
  }
}
