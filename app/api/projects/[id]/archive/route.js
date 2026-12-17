import { jsonError, readJson } from "@/lib/http";
import { setProjectArchived } from "@/lib/projects";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function POST(request, { params }) {
  try {
    const { id } = await params;
    const body = await readJson(request);
    const project = await setProjectArchived(id, body.archived);
    return Response.json({ project });
  } catch (error) {
    return jsonError(error);
  }
}
