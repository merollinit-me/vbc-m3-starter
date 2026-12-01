// Service requests endpoint: list (GET) and create (POST).
import { readRequests, sortNewestFirst, appendEntry } from "../../../lib/requests";
import { validateRequest, readJsonBody } from "../../../lib/validation";

// GET /api/requests — every request, newest first.
export async function GET() {
  try {
    const requests = sortNewestFirst(await readRequests());
    return Response.json({ requests }, { status: 200 });
  } catch (error) {
    console.error("GET /api/requests failed:", error);
    return Response.json(
      { error: "Could not load requests. Please try again." },
      { status: 500 }
    );
  }
}

// POST /api/requests — validate a new request on the server, save it with
// status "New", and return it.
export async function POST(request) {
  try {
    const { error, entry } = validateRequest(await readJsonBody(request));
    if (error) {
      return Response.json({ error }, { status: 400 });
    }

    const saved = await appendEntry({
      created_at: new Date().toISOString(),
      ...entry,
      status: "New",
    });

    return Response.json({ request: saved }, { status: 201 });
  } catch (error) {
    console.error("POST /api/requests failed:", error);
    return Response.json(
      { error: "Could not save the request. Please try again." },
      { status: 500 }
    );
  }
}
