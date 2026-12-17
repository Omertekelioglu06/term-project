export class AppError extends Error {
  constructor(code, message, status = 400, details = undefined) {
    super(message);
    this.name = "AppError";
    this.code = code;
    this.status = status;
    this.details = details;
  }
}

export class DatabaseConfigError extends AppError {
  constructor(message = "DATABASE_URL tanımlı değil. Veriler kaydedilemez.") {
    super("DATABASE_URL_MISSING", message, 503);
    this.name = "DatabaseConfigError";
  }
}
