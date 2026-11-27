"use client";

import { useEffect, useState } from "react";
import Bracket from "@/components/bracket";
import MSeriesTicket from "@/components/mseries-ticket";
import { MatchInput, PreMatchDialog } from "@/components/match-flow";
import { PLAYOFF_CUTOFF, type RunFn } from "@/lib/api";
import { AdvancePlayoffs, NextSeason, SubmitMatch } from "../../wailsjs/go/main/App";
import type { main } from "../../wailsjs/go/models";

export default function PlayoffView({
  state,
  error,
  run,
  onBack,
}: {
  state: main.State;
  error: string | null;
  run: RunFn;
  onBack: () => void;
}) {
  const [view, setView] = useState<"bracket" | "pre" | "play">("bracket");
  // Tiket muncul otomatis begitu user lolos, termasuk saat match terakhir baru disimpan.
  // Ditutup user lalu bisa dibuka lagi lewat tombol "Lihat Tiket".
  const [dismissed, setDismissed] = useState(false);

  const uid = state.userId;
  const userTeam = state.teams.find((t) => t.id === uid);
  const nameOf = (id: number) => state.teams.find((t) => t.id === id)?.name ?? "TBD";
  const rankOf = (id: number) => state.standings.find((s) => s.teamId === id)?.rank ?? 0;
  const seeded = state.standings.slice(0, PLAYOFF_CUTOFF).some((s) => s.teamId === uid);

  // Semua tim yang sudah lolos ke M-Series, termasuk tim AI.
  const qualified = (state.mSeriesTeamIds ?? [])
    .map((id) => state.teams.find((t) => t.id === id))
    .filter((t): t is main.Team => t !== undefined);
  const userQualified = state.mSeriesQualified;
  const showTicket = userQualified && !dismissed;

  const next = state.matches.find((m) => m.id === state.nextMatchId && m.stage !== "REGULAR");
  const opponentId = next ? (next.teamA === uid ? next.teamB : next.teamA) : 0;
  const finished = state.phase === "FINISHED";

  async function onPrimary() {
    if (next) return setView("pre");
    await run(AdvancePlayoffs());
  }

  // Setelah season baru dibuat, kembali ke dashboard.
  async function startNextSeason() {
    if (await run(NextSeason())) onBack();
  }

  async function saveResult(games: boolean[]) {
    if (!next) return;
    await run(SubmitMatch(next.id, games));
    setView("bracket");
  }

  if (view === "play" && next) {
    return (
      <MatchInput
        userName={nameOf(uid)}
        userLogoUrl={userTeam?.logoUrl}
        opponentName={nameOf(opponentId)}
        opponentLogoUrl={state.teams.find((t) => t.id === opponentId)?.logoUrl}
        bestOf={next.bestOf}
        onSubmit={saveResult}
        onBack={() => setView("bracket")}
      />
    );
  }

  return (
    <main className="mx-auto w-full max-w-[1600px] flex-1 space-y-8 px-6 py-10 lg:px-10">
      {view === "pre" && next && (
        <PreMatchDialog
          opponentName={nameOf(opponentId)}
          stageLabel={next.label}
          bestOf={next.bestOf}
          venue="Netral"
          rank={rankOf(uid)}
          opponentRank={rankOf(opponentId)}
          onStart={() => setView("play")}
          onClose={() => setView("bracket")}
        />
      )}

      {error && (
        <p role="alert" className="rounded-md border border-accent bg-accent/10 px-4 py-3 text-sm text-accent">
          {error}
        </p>
      )}

      <header className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <p className="font-mono text-xs tracking-widest text-muted uppercase">Season {state.seasonNumber} · Playoffs</p>
          <h1 className="text-3xl font-black">Bracket Playoff</h1>
        </div>
        <div className="flex gap-3">
          <button
            type="button"
            onClick={onBack}
            className="rounded-md border border-line px-4 py-2 text-muted transition-colors hover:text-text focus-visible:outline-2 focus-visible:outline-gold"
          >
            Kembali ke Dashboard
          </button>
          {!finished && (
            <button
              type="button"
              onClick={onPrimary}
              className="rounded-md bg-accent px-6 py-2 font-bold text-white transition-colors hover:bg-accent/85 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-gold"
            >
              {next ? "Lanjut ke Match" : "Simulasikan Playoff"}
            </button>
          )}
          {finished && (
            <button
              type="button"
              onClick={startNextSeason}
              className="rounded-md bg-accent px-6 py-2 font-bold text-white transition-colors hover:bg-accent/85 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-gold"
            >
              Season Berikutnya
            </button>
          )}
        </div>
      </header>

      {!seeded && (
        <p className="rounded-xl border border-line bg-surface p-5 text-sm text-muted">
          Kamu tidak lolos ke Playoffs. Bracket tetap dimainkan untuk tim lain.
        </p>
      )}

      {qualified.length > 0 && (
        <div role="alert" className="flex flex-wrap items-center justify-between gap-4 rounded-xl border border-gold bg-gold/10 p-5">
          <div>
            <p className="text-xl font-black text-gold">
              {userQualified ? "Tiket M-Series didapat" : "Tiket M-Series terbit"}
            </p>
            <p className="mt-1 text-sm">
              {userQualified
                ? state.championId === uid
                  ? "Juara MPL ID. Kamu lolos ke M-Series."
                  : "Kamu lolos ke M-Series."
                : `${qualified.length} tim sudah lolos ke M-Series.`}
            </p>
          </div>
          <button
            type="button"
            onClick={() => setDismissed(false)}
            className="rounded-md bg-gold px-5 py-2 font-bold text-base transition-opacity hover:opacity-85 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-text"
          >
            Lihat Tiket
          </button>
        </div>
      )}

      {showTicket && qualified.length > 0 && (
        <TicketModal teams={qualified} onClose={() => setDismissed(true)} />
      )}

      <section className="rounded-xl border border-line bg-surface p-5">
        <Bracket teams={state.teams} matches={state.matches} userId={uid} />
      </section>
    </main>
  );
}

// TicketModal menampilkan semua tiket yang lolos. Tutup lewat tombol atau Esc.
function TicketModal({ teams, onClose }: { teams: main.Team[]; onClose: () => void }) {
  useEffect(() => {
    function onKey(e: KeyboardEvent) {
      if (e.key === "Escape") onClose();
    }
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [onClose]);

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Tiket M-Series"
      className="fixed inset-0 z-50 overflow-y-auto bg-black/70 p-6"
    >
      <div className="mx-auto flex w-full max-w-[1100px] flex-col items-center gap-8 py-8">
        {teams.map((t, i) => (
          <MSeriesTicket key={t.id} team={t} delay={i * 0.25} />
        ))}
        <button
          type="button"
          onClick={onClose}
          className="rounded-md border border-line bg-surface px-4 py-2 text-muted transition-colors hover:text-text focus-visible:outline-2 focus-visible:outline-gold"
        >
          Tutup
        </button>
      </div>
    </div>
  );
}
