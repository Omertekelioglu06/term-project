import { createEpic, listEpics } from "@/lib/epics";
import { jsonError, readJson } from "@/lib/http";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET(_request, { params }) {
  try {
    const { id } = await params;
    const epics = await listEpics(id);
    return Response.json({ epics });
  } catch (error) {
    return jsonError(error);
  }
}

export async function POST(request, { params }) {
  try {
    const { id } = await params;
    const epic = await createEpic(id, await readJson(request));
    return Response.json({ epic }, { status: 201 });
  } catch (error) {
    return jsonError(error);
  }
}
