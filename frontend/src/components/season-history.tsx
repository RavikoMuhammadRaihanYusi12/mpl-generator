"use client";

import { useEffect, useState } from "react";
import { GetSeasonHistory } from "../../wailsjs/go/main/App";
import type { main } from "../../wailsjs/go/models";

const STATUS_LABEL: Record<string, string> = {
  REGULAR: "Regular Season",
  PLAYOFFS: "Playoffs",
  FINISHED: "Selesai",
};

export default function SeasonHistory({ onBack }: { onBack: () => void }) {
  const [rows, setRows] = useState<main.SeasonSummary[] | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    GetSeasonHistory()
      .then(setRows)
      .catch((e) => setError(String(e)));
  }, []);

  return (
    <main className="mx-auto w-full max-w-[1600px] flex-1 space-y-8 px-6 py-10 lg:px-10">
      <header className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <p className="font-mono text-xs tracking-widest text-muted uppercase">Arsip</p>
          <h1 className="text-3xl font-black">Riwayat Season</h1>
        </div>
        <button
          type="button"
          onClick={onBack}
          className="rounded-md border border-line px-4 py-2 text-muted transition-colors hover:text-text focus-visible:outline-2 focus-visible:outline-gold"
        >
          Kembali ke Dashboard
        </button>
      </header>

      {error && (
        <p role="alert" className="rounded-md border border-accent bg-accent/10 px-4 py-3 text-sm text-accent">
          {error}
        </p>
      )}

      {rows === null && !error && <p className="text-sm text-muted">Memuat riwayat...</p>}

      {rows && (
        <div className="overflow-x-auto rounded-xl border border-line bg-surface">
          <table className="w-full text-sm">
            <caption className="sr-only">Riwayat season</caption>
            <thead>
              <tr className="border-b border-line text-left text-muted">
                <th scope="col" className="px-4 py-3 font-medium">Season</th>
                <th scope="col" className="px-4 py-3 font-medium">Status</th>
                <th scope="col" className="px-4 py-3 font-medium">Peringkat</th>
                <th scope="col" className="px-4 py-3 font-medium">W-L</th>
                <th scope="col" className="px-4 py-3 font-medium">Juara</th>
                <th scope="col" className="px-4 py-3 font-medium">M-Series</th>
              </tr>
            </thead>
            <tbody>
              {rows.map((s) => (
                <tr key={s.number} className="border-b border-line/60">
                  <td className="px-4 py-3 font-bold">Season {s.number}</td>
                  <td className="px-4 py-3">{STATUS_LABEL[s.status] ?? s.status}</td>
                  <td className="px-4 py-3 tabular-nums">{s.rank > 0 ? `#${s.rank}` : "–"}</td>
                  <td className="px-4 py-3 tabular-nums">
                    {s.wins}-{s.losses}
                  </td>
                  <td className="px-4 py-3">{s.championName || "–"}</td>
                  <td className="px-4 py-3">
                    {s.mSeriesQualified ? <span className="font-bold text-gold">Lolos</span> : "–"}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </main>
  );
}
