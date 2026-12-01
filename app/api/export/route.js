// CSV download behind the "Export CSV" link.
import { readRequests, sortNewestFirst, toCsv } from "../../../lib/requests";

// GET /api/export — every request, newest first, as a downloadable CSV file.
export async function GET() {
  try {
    const csv = toCsv(sortNewestFirst(await readRequests()));
    return new Response(csv, {
      status: 200,
      headers: {
        "Content-Type": "text/csv; charset=utf-8",
        "Content-Disposition": 'attachment; filename="morrowlane-requests.csv"',
      },
    });
  } catch (error) {
    console.error("GET /api/export failed:", error);
    return Response.json(
      { error: "Could not export requests. Please try again." },
      { status: 500 }
    );
  }
}
