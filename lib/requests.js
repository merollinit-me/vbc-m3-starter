// Data helpers for the request portal.
import { promises as fs } from "fs";
import path from "path";

// Starter data shipped with the project (never written to).
const SEED_PATH = path.join(process.cwd(), "data", "seed-requests.csv");
// New form submissions are appended here. Created on first save.
const ENTRIES_PATH = path.join(process.cwd(), "data", "entries.csv");
// Status changes made from the table, keyed by request id. Kept separate so
// the seed file is never modified. Created on the first status change.
const STATUS_PATH = path.join(process.cwd(), "data", "status-updates.json");

export const COLUMNS = [
  "created_at",
  "requester_name",
  "location",
  "description",
  "priority",
  "status",
];

// Parse CSV text into rows of fields. Handles values wrapped in double quotes
// (which may contain commas or line breaks) and "" as an escaped quote.
function parseCsv(text) {
  const rows = [];
  let row = [];
  let field = "";
  let inQuotes = false;

  for (let i = 0; i < text.length; i++) {
    const char = text[i];
    if (inQuotes) {
      if (char === '"' && text[i + 1] === '"') {
        field += '"';
        i++;
      } else if (char === '"') {
        inQuotes = false;
      } else {
        field += char;
      }
    } else if (char === '"') {
      inQuotes = true;
    } else if (char === ",") {
      row.push(field);
      field = "";
    } else if (char === "\n" || char === "\r") {
      if (char === "\r" && text[i + 1] === "\n") i++;
      row.push(field);
      rows.push(row);
      row = [];
      field = "";
    } else {
      field += char;
    }
  }
  if (field !== "" || row.length > 0) {
    row.push(field);
    rows.push(row);
  }
  return rows.filter((r) => r.some((value) => value.trim() !== ""));
}

// Turn one value into a safe CSV field, quoting it when needed.
function toCsvField(value) {
  const text = String(value ?? "");
  if (/[",\r\n]/.test(text)) {
    return '"' + text.replace(/"/g, '""') + '"';
  }
  return text;
}

async function readCsvFile(filePath) {
  let text;
  try {
    text = await fs.readFile(filePath, "utf8");
  } catch (error) {
    if (error.code === "ENOENT") return [];
    throw error;
  }
  const rows = parseCsv(text);
  if (rows.length === 0) return [];
  const headers = rows[0].map((h) => h.trim());
  return rows.slice(1).map((values) => {
    const row = {};
    headers.forEach((header, i) => {
      row[header] = (values[i] ?? "").trim();
    });
    return row;
  });
}

async function readStatusUpdates() {
  try {
    return JSON.parse(await fs.readFile(STATUS_PATH, "utf8"));
  } catch (error) {
    if (error.code === "ENOENT") return {};
    throw error;
  }
}

// Every request: the seed rows, then saved entries. Ids are assigned
// 1, 2, 3... in that order, since neither CSV has an id column.
// Any status changed from the table replaces the status in the CSV.
export async function readRequests() {
  const seed = await readCsvFile(SEED_PATH);
  const entries = await readCsvFile(ENTRIES_PATH);
  const statusUpdates = await readStatusUpdates();
  return [...seed, ...entries].map((row, index) => {
    const id = index + 1;
    const request = { id, ...row };
    if (statusUpdates[id]) request.status = statusUpdates[id];
    return request;
  });
}

// Change one request's status. Returns the updated request, or null if no
// request has that id.
export async function updateStatus(id, status) {
  const requests = await readRequests();
  const request = requests.find((r) => r.id === id);
  if (!request) return null;

  const statusUpdates = await readStatusUpdates();
  statusUpdates[id] = status;
  await fs.writeFile(STATUS_PATH, JSON.stringify(statusUpdates, null, 2) + "\n", "utf8");

  return { ...request, status };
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

// Append one entry to data/entries.csv (adding the header row if the file is
// new) and return it with its id.
export async function appendEntry(entry) {
  let exists = true;
  try {
    await fs.access(ENTRIES_PATH);
  } catch {
    exists = false;
  }

  const line = COLUMNS.map((column) => toCsvField(entry[column])).join(",");
  const text = (exists ? "" : COLUMNS.join(",") + "\n") + line + "\n";
  await fs.appendFile(ENTRIES_PATH, text, "utf8");

  const all = await readRequests();
  return all[all.length - 1];
}

// Newest first, as the front end expects.
export function sortNewestFirst(requests) {
  return [...requests].sort(
    (a, b) => new Date(b.created_at) - new Date(a.created_at)
  );
}
