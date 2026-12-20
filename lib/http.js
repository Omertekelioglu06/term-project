import { AppError } from "./errors.js";

const CONNECTION_CODES = new Set([
  "ECONNREFUSED",
  "ENOTFOUND",
  "EAI_AGAIN",
  "ETIMEDOUT",
  "ECONNRESET",
  "57P01",
  "08006",
  "08001",
  "28P01",
  "3D000",
]);

export function errorBody(error) {
  if (error instanceof AppError) {
    return {
      status: error.status,
      body: {
        error: error.message,
        code: error.code,
        ...(error.details ? { details: error.details } : {}),
      },
    };
  }

  if (error?.code === "42P01") {
    return {
      status: 503,
      body: {
        error: "The database schema is not ready. Apply the migration files to the development database.",
        code: "SCHEMA_MISSING",
      },
    };
  }

  if (CONNECTION_CODES.has(error?.code)) {
    return {
      status: 503,
      body: {
        error: "Could not connect to the database. Check the DATABASE_URL target and the PostgreSQL service.",
        code: "DATABASE_UNAVAILABLE",
      },
    };
  }

  return {
    status: 500,
    body: { error: "An unexpected error occurred.", code: "INTERNAL" },
  };
}

export function jsonError(error) {
  const mapped = errorBody(error);
  return Response.json(mapped.body, { status: mapped.status });
}

export async function readJson(request) {
  let body;
  try {
    body = await request.json();
  } catch {
    throw new AppError("INVALID_JSON", "The request body must be valid JSON.", 400);
  }
  if (!body || typeof body !== "object" || Array.isArray(body)) {
    throw new AppError("INVALID_JSON", "The request body must be a JSON object.", 400);
  }
  return body;
}
