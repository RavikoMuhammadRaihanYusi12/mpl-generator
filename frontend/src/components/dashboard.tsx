"use client";

import { useState } from "react";
import { MatchInput, PreMatchDialog } from "@/components/match-flow";
import { PLAYOFF_CUTOFF, type RunFn } from "@/lib/api";
import { SimulateRegularUntil, SubmitMatch } from "../../wailsjs/go/main/App";
import type { main } from "../../wailsjs/go/models";

export default function Dashboard({
  state,
  error,
  run,
  onOpenPlayoffs,
  onOpenHistory,
  onOpenTeams,
}: {
  state: main.State;
  error: string | null;
  run: RunFn;
  onOpenPlayoffs: () => void;
  onOpenHistory: () => void;
  onOpenTeams: () => void;
}) {
  const [view, setView] = useState<"dashboard" | "pre" | "play">("dashboard");
  const uid = state.userId;
  const user = state.teams.find((t) => t.id === uid);
  const mine = state.standings.find((s) => s.teamId === uid);
  const nameOf = (id: number) => state.teams.find((t) => t.id === id)?.name ?? "?";
  const rankOf = (id: number) => state.standings.find((s) => s.teamId === id)?.rank ?? 0;

  const regular = state.matches.filter((m) => m.stage === "REGULAR");
  const involvesUser = (m: main.Match) => m.teamA === uid || m.teamB === uid;
  const next = regular.find((m) => m.id === state.nextMatchId);
  const opponentId = next ? (next.teamA === uid ? next.teamB : next.teamA) : 0;
  const history = regular.filter((m) => m.completed && involvesUser(m));
  // Semua match selesai di season ini, terbaru di atas.
  const allDone = state.matches.filter((m) => m.completed).slice().reverse();
  const remaining = regular.filter((m) => !m.completed && involvesUser(m)).length;
  const maxRound = Math.max(...regular.map((m) => m.round));

  if (!user || !mine) return null;
  const net = mine.gameWins - mine.gameLosses;

  // Simulasi match AI sampai ronde match user, lalu buka dialog pra-match.
  async function openMatch() {
    if (!next) return;
    if (!(await run(SimulateRegularUntil(next.round)))) return;
    setView("pre");
  }

  async function onPrimary() {
    if (next) return openMatch();
    if (state.phase === "REGULAR") {
      await run(SimulateRegularUntil(maxRound));
      return;
    }
    onOpenPlayoffs();
  }

  const primaryLabel = next
    ? "Lanjut ke Match"
    : state.phase === "REGULAR"
      ? "Simulasikan Sisa Musim"
      : "Buka Playoffs";

  async function saveResult(games: boolean[]) {
    if (!next) return;
    await run(SubmitMatch(next.id, games));
    setView("dashboard");
  }

  if (view === "play" && next) {
    return (
      <MatchInput
        userName={user.name}
        userLogoUrl={user.logoUrl}
        opponentName={nameOf(opponentId)}
        opponentLogoUrl={state.teams.find((t) => t.id === opponentId)?.logoUrl}
        bestOf={next.bestOf}
        onSubmit={saveResult}
        onBack={() => setView("dashboard")}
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
          venue={next.teamA === uid ? "Kandang" : "Tandang"}
          rank={rankOf(uid)}
          opponentRank={rankOf(opponentId)}
          onStart={() => setView("play")}
          onClose={() => setView("dashboard")}
        />
      )}

      {error && (
        <p role="alert" className="rounded-md border border-accent bg-accent/10 px-4 py-3 text-sm text-accent">
          {error}
        </p>
      )}

      <header className="flex flex-wrap items-center justify-between gap-4">
        <div className="flex items-center gap-4">
          <TeamMark name={user.name} logoUrl={user.logoUrl} />
          <div>
            <p className="font-mono text-xs tracking-widest text-muted uppercase">
              Season {state.seasonNumber} · Regular Season
            </p>
            <h1 className="text-3xl font-black">{user.name}</h1>
          </div>
        </div>
        <div className="flex gap-3">
          <button
            type="button"
            onClick={onOpenTeams}
            className="rounded-md border border-line px-4 py-3 text-muted transition-colors hover:text-text focus-visible:outline-2 focus-visible:outline-gold"
          >
            Manajemen Tim
          </button>
          <button
            type="button"
            onClick={onOpenHistory}
            className="rounded-md border border-line px-4 py-3 text-muted transition-colors hover:text-text focus-visible:outline-2 focus-visible:outline-gold"
          >
            Riwayat Season
          </button>
          <button
            type="button"
            onClick={onPrimary}
            className="rounded-md bg-accent px-6 py-3 font-bold text-white transition-colors hover:bg-accent/85 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-gold"
          >
            {primaryLabel}
          </button>
        </div>
      </header>

      <section className="grid gap-4 sm:grid-cols-3">
        <StatCard label="Win-Loss" value={`${mine.wins}-${mine.losses}`} />
        <StatCard label="Net Game Wins" value={`${net > 0 ? "+" : ""}${net}`} />
        <StatCard label="Match Tersisa" value={String(remaining)} />
      </section>

      <div className="grid gap-6 lg:grid-cols-3">
        <section className="rounded-xl border border-line bg-surface p-5 lg:col-span-2">
          <h2 className="text-sm font-semibold tracking-wider text-muted uppercase">Klasemen</h2>
          <div className="mt-4 overflow-x-auto">
            <table className="w-full text-sm">
              <caption className="sr-only">Klasemen Regular Season</caption>
              <thead>
                <tr className="border-b border-line text-left text-muted">
                  <th scope="col" className="py-2 pr-3 font-medium">Pos</th>
                  <th scope="col" className="py-2 font-medium">Tim</th>
                  <th scope="col" className="py-2 text-right font-medium">Match Point</th>
                  <th scope="col" className="py-2 text-right font-medium">Match W-L</th>
                  <th scope="col" className="py-2 text-right font-medium">Match Rate</th>
                  <th scope="col" className="py-2 text-right font-medium">Game W-L</th>
                  <th scope="col" className="py-2 text-right font-medium">Game Rate</th>
                </tr>
              </thead>
              <tbody>
                {state.standings.map((s) => {
                  const team = state.teams.find((t) => t.id === s.teamId);
                  const isUser = s.teamId === uid;
                  const inPlayoffs = s.rank <= PLAYOFF_CUTOFF;
                  const matches = s.wins + s.losses;
                  const games = s.gameWins + s.gameLosses;
                  const matchPoint = s.gameWins - s.gameLosses;
                  return (
                    <tr
                      key={s.teamId}
                      className={[
                        "border-b border-line/60 transition-colors hover:bg-line/30",
                        inPlayoffs ? "border-l-2 border-l-gold" : "border-l-2 border-l-transparent text-muted",
                        isUser ? "bg-accent/10 font-bold text-text" : "",
                      ].join(" ")}
                    >
                      <td className="py-2 pr-3">
                        <span className="inline-flex items-center gap-2 tabular-nums">
                          {s.rank}
                          <RankMove from={s.prevRank} to={s.rank} />
                        </span>
                      </td>
                      <td className="py-2">
                        <span className="flex items-center gap-2">
                          <TeamMark name={team?.name ?? ""} logoUrl={team?.logoUrl ?? ""} />
                          {team?.name}
                          {isUser && <span className="text-xs text-accent">(Kamu)</span>}
                        </span>
                      </td>
                      <td className="py-2 text-right font-bold tabular-nums text-accent">
                        {matchPoint > 0 ? "+" : ""}
                        {matchPoint}
                      </td>
                      <td className="py-2 text-right tabular-nums">
                        {s.wins}-{s.losses}
                      </td>
                      <td className="py-2 text-right tabular-nums">{percent(s.wins, matches)}</td>
                      <td className="py-2 text-right tabular-nums">
                        {s.gameWins}-{s.gameLosses}
                      </td>
                      <td className="py-2 text-right tabular-nums">{percent(s.gameWins, games)}</td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
          <p className="mt-4 text-xs text-muted">
            Rank 1–{PLAYOFF_CUTOFF} lolos ke Playoffs (garis emas). Rank {PLAYOFF_CUTOFF + 1}–
            {state.standings.length} tereliminasi (teks redup).
          </p>
        </section>

        <aside className="space-y-6">
          <section className="rounded-xl border border-line bg-surface p-5">
            <h2 className="text-sm font-semibold tracking-wider text-muted uppercase">Match Berikutnya</h2>
            {next ? (
              <div className="mt-3 space-y-1">
                <p className="text-lg font-bold">vs {nameOf(opponentId)}</p>
                <p className="text-sm text-muted">
                  {next.label} · Bo{next.bestOf} · {next.teamA === uid ? "Kandang" : "Tandang"}
                </p>
              </div>
            ) : (
              <p className="mt-3 text-sm text-muted">Tidak ada match tersisa.</p>
            )}
          </section>

          <section className="rounded-xl border border-line bg-surface p-5">
            <h2 className="text-sm font-semibold tracking-wider text-muted uppercase">Riwayat Match</h2>
            {history.length === 0 ? (
              <p className="mt-3 text-sm text-muted">Belum ada match selesai.</p>
            ) : (
              <ul className="mt-3 divide-y divide-line">
                {history.map((m) => {
                  const won = m.teamA === uid ? m.scoreA > m.scoreB : m.scoreB > m.scoreA;
                  const userGames = m.teamA === uid ? m.scoreA : m.scoreB;
                  const oppGames = m.teamA === uid ? m.scoreB : m.scoreA;
                  const oppId = m.teamA === uid ? m.teamB : m.teamA;
                  return (
                    <li key={m.id} className="flex items-center justify-between py-2 text-sm">
                      <span>
                        {m.label} vs {nameOf(oppId)}
                      </span>
                      <span className={won ? "font-bold text-gold" : "font-bold text-accent"}>
                        {won ? "W" : "L"} {userGames}-{oppGames}
                      </span>
                    </li>
                  );
                })}
              </ul>
            )}
          </section>
        </aside>
      </div>

      <section className="rounded-xl border border-line bg-surface p-5">
        <h2 className="text-sm font-semibold tracking-wider text-muted uppercase">Riwayat Match Semua Tim</h2>
        {allDone.length === 0 ? (
          <p className="mt-3 text-sm text-muted">Belum ada match selesai.</p>
        ) : (
          <div className="mt-4 max-h-96 overflow-auto">
            <table className="w-full text-sm">
              <caption className="sr-only">Riwayat match semua tim</caption>
              <thead>
                <tr className="border-b border-line text-left text-muted">
                  <th scope="col" className="py-2 pr-3 font-medium">Match</th>
                  <th scope="col" className="py-2 font-medium">Tim A</th>
                  <th scope="col" className="py-2 text-center font-medium">Skor</th>
                  <th scope="col" className="py-2 text-right font-medium">Tim B</th>
                </tr>
              </thead>
              <tbody>
                {allDone.map((m) => {
                  const involves = m.teamA === uid || m.teamB === uid;
                  return (
                    <tr key={m.id} className={`border-b border-line/60 ${involves ? "bg-accent/10" : ""}`}>
                      <td className="py-2 pr-3 text-muted">
                        {m.label} · Bo{m.bestOf}
                      </td>
                      <td className={`py-2 ${m.scoreA > m.scoreB ? "font-bold text-gold" : ""}`}>
                        {nameOf(m.teamA)}
                      </td>
                      <td className="py-2 text-center font-mono tabular-nums">
                        {m.scoreA}-{m.scoreB}
                      </td>
                      <td className={`py-2 text-right ${m.scoreB > m.scoreA ? "font-bold text-gold" : ""}`}>
                        {nameOf(m.teamB)}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </main>
  );
}

// percent menampilkan rasio menang. Tanpa match, rasio tidak ada.
function percent(won: number, total: number) {
  return total === 0 ? "–" : `${Math.round((won / total) * 100)}%`;
}

// RankMove menunjukkan perubahan posisi dibanding ronde sebelumnya. prevRank 0 berarti belum ada pembanding.
function RankMove({ from, to }: { from: number; to: number }) {
  if (!from) return null;
  if (to < from) return <span className="text-xs text-emerald-500" aria-label={`naik dari ${from}`}>▲</span>;
  if (to > from) return <span className="text-xs text-accent" aria-label={`turun dari ${from}`}>▼</span>;
  return <span className="text-xs text-muted" aria-label="tetap">=</span>;
}

function StatCard({ label, value }: { label: string; value: string }) {
  return (
    <div className="rounded-xl border border-line bg-surface p-5">
      <p className="text-sm text-muted">{label}</p>
      <p className="mt-1 text-3xl font-bold">{value}</p>
    </div>
  );
}

function TeamMark({ name, logoUrl }: { name: string; logoUrl: string }) {
  if (logoUrl) {
    return (
      // eslint-disable-next-line @next/next/no-img-element
      <img src={logoUrl} alt="" className="size-7 shrink-0 rounded object-cover" />
    );
  }
  return (
    <span
      aria-hidden="true"
      className="flex size-7 shrink-0 items-center justify-center rounded bg-line text-xs font-bold"
    >
      {name.slice(0, 2).toUpperCase()}
    </span>
  );
}
