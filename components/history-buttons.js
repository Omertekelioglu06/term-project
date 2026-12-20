"use client";

export function HistoryButtons() {
  return (
    <div className="history-buttons">
      <button className="secondary small" type="button" onClick={() => window.history.back()}>Back</button>
      <button className="secondary small" type="button" onClick={() => window.history.forward()}>Forward</button>
    </div>
  );
}
