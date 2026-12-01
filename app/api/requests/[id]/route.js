// Update one request's status (the dropdown in each table row).
import { updateStatus } from "../../../../lib/requests";
import { STATUSES, readJsonBody } from "../../../../lib/validation";

// PATCH /api/requests/[id] — body: { "status": "In Progress" }
export async function PATCH(request, { params }) {
  try {
    const { id: rawId } = await params;
    const id = Number(rawId);
    if (!Number.isInteger(id) || id < 1) {
      return Response.json(
        { error: `No request found with id ${rawId}.` },
        { status: 404 }
      );
    }

    const body = await readJsonBody(request);
    const status = typeof body?.status === "string" ? body.status.trim() : "";
    if (!STATUSES.includes(status)) {
      return Response.json(
        { error: "Status must be New, In Progress, or Complete." },
        { status: 400 }
      );
    }

    const updated = await updateStatus(id, status);
    if (!updated) {
      return Response.json(
        { error: `No request found with id ${id}.` },
        { status: 404 }
      );
    }

    return Response.json({ request: updated }, { status: 200 });
  } catch (error) {
    console.error("PATCH /api/requests/[id] failed:", error);
    return Response.json(
      { error: "Could not update that status. Please try again." },
      { status: 500 }
    );
  }
}
