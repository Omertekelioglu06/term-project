"use client";

export default function AppError({ error, reset }) {
  return (
    <div className="alert" role="alert">
      <strong>The action could not be completed.</strong>
      <p>{error?.message || "An unexpected error occurred."}</p>
      <button type="button" onClick={() => reset()}>
        Try again
      </button>
    </div>
  );
}
