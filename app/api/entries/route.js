// Form submissions endpoint, with server-side validation.
import { appendEntry } from "../../../lib/requests";
import { validateRequest, readJsonBody } from "../../../lib/validation";

// POST /api/entries — validate a form submission, save it as a new row in
// data/entries.csv, and return the saved entry.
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

    return Response.json({ entry: saved }, { status: 201 });
  } catch (error) {
    console.error("POST /api/entries failed:", error);
    return Response.json(
      {
        error: "Could not save the entry. Please try again.",
        // Extra detail while running locally only, to help debugging.
        ...(process.env.NODE_ENV === "development"
          ? { detail: `${error.code || ""} ${error.message}`.trim() }
          : {}),
      },
      { status: 500 }
    );
  }
}
