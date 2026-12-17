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
        error: "Veritabanı şeması hazır değil. Migration dosyalarını geliştirme veritabanına uygulayın.",
        code: "SCHEMA_MISSING",
      },
    };
  }

  if (CONNECTION_CODES.has(error?.code)) {
    return {
      status: 503,
      body: {
        error: "Veritabanına bağlanılamadı. DATABASE_URL hedefini ve PostgreSQL servisini kontrol edin.",
        code: "DATABASE_UNAVAILABLE",
      },
    };
  }

  return {
    status: 500,
    body: { error: "Beklenmeyen bir hata oluştu.", code: "INTERNAL" },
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
    throw new AppError("INVALID_JSON", "İstek gövdesi geçerli JSON olmalıdır.", 400);
  }
  if (!body || typeof body !== "object" || Array.isArray(body)) {
    throw new AppError("INVALID_JSON", "İstek gövdesi bir JSON nesnesi olmalıdır.", 400);
  }
  return body;
}
