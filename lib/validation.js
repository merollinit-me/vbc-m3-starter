// Server-side validation for new service requests.
// Shared by POST /api/requests and POST /api/entries so the rules stay in one place.

export const LOCATIONS = ["Minneapolis", "Chicago", "Denver", "Austin"];
export const PRIORITIES = ["Low", "Medium", "High", "Urgent"];
export const MAX_DESCRIPTION = 500;
export const STATUSES = ["New", "In Progress", "Complete"];

const REQUIRED_FIELDS = {
  requester_name: "Requester name",
  location: "Location",
  description: "Description",
  priority: "Priority",
};

// Check a submission. Returns { error } with a message the form can show,
// or { entry } with the cleaned-up (trimmed) values.
export function validateRequest(body) {
  if (!body || typeof body !== "object" || Array.isArray(body)) {
    return { error: "The submission could not be read. Please try again." };
  }

  const entry = {};
  for (const [key, label] of Object.entries(REQUIRED_FIELDS)) {
    const raw = body[key];
    if (raw !== undefined && raw !== null && typeof raw !== "string") {
      return { error: `${label} must be text.` };
    }
    const value = (raw ?? "").trim();
    if (!value) {
      return { error: `${label} is required.` };
    }
    entry[key] = value;
  }

  if (!LOCATIONS.includes(entry.location)) {
    return { error: "Location must be Minneapolis, Chicago, Denver, or Austin." };
  }
  if (!PRIORITIES.includes(entry.priority)) {
    return { error: "Priority must be Low, Medium, High, or Urgent." };
  }
  if (entry.description.length > MAX_DESCRIPTION) {
    return {
      error: `Description must be ${MAX_DESCRIPTION} characters or fewer (it is ${entry.description.length}).`,
    };
  }

  return { entry };
}

// Read the JSON body of a request. Returns undefined if it isn't valid JSON.
export async function readJsonBody(request) {
  try {
    return await request.json();
  } catch {
    return undefined;
  }
}
