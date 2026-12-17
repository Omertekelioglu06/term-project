import { readinessPayload } from "@/lib/health";
import { jsonError } from "@/lib/http";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET() {
  try {
    return Response.json(await readinessPayload());
  } catch (error) {
    return jsonError(error);
  }
}
