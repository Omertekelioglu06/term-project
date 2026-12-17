"use client";

export default function AppError({ error, reset }) {
  return (
    <div className="alert" role="alert">
      <strong>İşlem tamamlanamadı.</strong>
      <p>{error?.message || "Beklenmeyen bir hata oluştu."}</p>
      <button type="button" onClick={() => reset()}>
        Yeniden dene
      </button>
    </div>
  );
}
