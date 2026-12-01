// Data helpers for the request portal.
// Requests are stored in the Supabase table "entries", reached through
// Supabase's built-in REST API. Settings come from environment variables:
// .env.local on your computer, and Project configuration → Environment
// variables on Netlify.

const TABLE = "entries";

export const COLUMNS = [
  "created_at",
  "requester_name",
  "location",
  "description",
  "priority",
  "status",
];

function settings() {
  const url = process.env.SUPABASE_URL;
  const key = process.env.SUPABASE_ANON_KEY;
  if (!url || !key) {
    throw new Error(
      "SUPABASE_URL and SUPABASE_ANON_KEY must be set (in .env.local locally, or in Netlify's environment variables)."
    );
  }
  return { url: url.replace(/\/+$/, ""), key };
}

// Call the Supabase REST API for the entries table and return the parsed JSON.
async function supabase(query, { method = "GET", body, prefer } = {}) {
  const { url, key } = settings();
  const headers = { apikey: key, "Content-Type": "application/json" };
  if (key.startsWith("eyJ")) {
    // Older-style anon keys are also sent as a bearer token.
    headers.Authorization = `Bearer ${key}`;
  }
  if (prefer) headers.Prefer = prefer;

  const response = await fetch(`${url}/rest/v1/${TABLE}${query}`, {
    method,
    headers,
    body: body === undefined ? undefined : JSON.stringify(body),
    cache: "no-store",
  });

  const text = await response.text();
  const data = text ? JSON.parse(text) : null;
  if (!response.ok) {
    throw new Error(
      `Supabase ${method} failed (${response.status}): ${data?.message || text}`
    );
  }
  return data;
}

// Every request, newest first.
export async function readRequests() {
  return supabase("?select=*&order=created_at.desc,id.desc");
}

// Save a new request and return it as stored (with its id and created_at).
export async function appendEntry(entry) {
  const rows = await supabase("", {
    method: "POST",
    body: {
      requester_name: entry.requester_name,
      location: entry.location,
      description: entry.description,
      priority: entry.priority,
      status: entry.status || "New",
    },
    prefer: "return=representation",
  });
  return rows[0];
}

// Change one request's status. Returns the updated request, or null if no
// request has that id.
export async function updateStatus(id, status) {
  const rows = await supabase(`?id=eq.${encodeURIComponent(id)}`, {
    method: "PATCH",
    body: { status },
    prefer: "return=representation",
  });
  return rows && rows.length > 0 ? rows[0] : null;
}

// Newest first, as the front end expects.
export function sortNewestFirst(requests) {
  return [...requests].sort(
    (a, b) => new Date(b.created_at) - new Date(a.created_at) || b.id - a.id
  );
}

// Turn one value into a safe CSV field, quoting it when needed.
function toCsvField(value) {
  const text = String(value ?? "");
  if (/[",\r\n]/.test(text)) {
    return '"' + text.replace(/"/g, '""') + '"';
  }
  return text;
}

// Build CSV text (header row + one row per request) for the export.
export function toCsv(requests) {
  const columns = ["id", ...COLUMNS];
  const lines = [columns.join(",")];
  for (const request of requests) {
    lines.push(columns.map((column) => toCsvField(request[column])).join(","));
  }
  return lines.join("\r\n") + "\r\n";
}
