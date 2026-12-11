// Every request to the backend goes through this file (see frontend/AGENTS.md).

const GENERIC_ERROR = "Something went wrong. Please try again.";

// Set by AuthContext, so a 401 from any request logs the user out of the app.
let handleUnauthorized = () => {};

export function setUnauthorizedHandler(handler) {
  handleUnauthorized = handler;
}

export class ApiError extends Error {
  constructor(message, status) {
    super(message);
    this.status = status;
  }
}

export async function apiRequest(path, { method = "GET", body } = {}) {
  const options = { method, headers: {} };
  if (body !== undefined) {
    options.headers["Content-Type"] = "application/json";
    options.body = JSON.stringify(body);
  }

  let response;
  try {
    // Relative path: the Vite dev proxy forwards /api to WildFly, and the session cookie goes along.
    response = await fetch(`/api${path}`, options);
  } catch {
    throw new ApiError("Cannot reach the server. Check your connection and try again.", 0);
  }

  if (response.status === 204) {
    return null;
  }

  // The backend always answers with JSON; anything else (for example a proxy error page) gives null.
  const data = await response.json().catch(() => null);

  if (!response.ok) {
    if (response.status === 401) {
      handleUnauthorized();
    }
    throw new ApiError(data?.error ?? GENERIC_ERROR, response.status);
  }
  return data;
}
