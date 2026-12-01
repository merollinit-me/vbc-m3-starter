import { readRequests } from "../../../lib/requests";

// GET /api/summary — numbers for the three tiles at the top of the page.
export async function GET() {
  try {
    const requests = await readRequests();

    const open = requests.filter((r) => r.status !== "Complete");
    const open_requests = open.length;
    const urgent_open = open.filter((r) => r.priority === "Urgent").length;

    // "This month" means the month of the most recent request in the data,
    // not today's month. Compared in UTC to match the timestamps.
    let completed_this_month = 0;
    if (requests.length > 0) {
      const latest = new Date(
        Math.max(...requests.map((r) => new Date(r.created_at).getTime()))
      );
      const year = latest.getUTCFullYear();
      const month = latest.getUTCMonth();
      completed_this_month = requests.filter((r) => {
        const d = new Date(r.created_at);
        return (
          r.status === "Complete" &&
          d.getUTCFullYear() === year &&
          d.getUTCMonth() === month
        );
      }).length;
    }

    return Response.json(
      { open_requests, urgent_open, completed_this_month },
      { status: 200 }
    );
  } catch (error) {
    console.error("GET /api/summary failed:", error);
    return Response.json(
      { error: "Could not load the summary. Please try again." },
      { status: 500 }
    );
  }
}
