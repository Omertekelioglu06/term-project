import { getEpic, updateEpic } from "@/lib/epics";
import { jsonError, readJson } from "@/lib/http";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET(_request, { params }) {
  try {
    const { id, epicId } = await params;
    const epic = await getEpic(id, epicId);
    return Response.json({ epic });
  } catch (error) {
    return jsonError(error);
  }
}

export async function PATCH(request, { params }) {
  try {
    const { id, epicId } = await params;
    const epic = await updateEpic(id, epicId, await readJson(request));
    return Response.json({ epic });
  } catch (error) {
    return jsonError(error);
  }
}
