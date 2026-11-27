"use client";

import { useEffect, useRef, useState } from "react";

function winsNeeded(bestOf: number) {
  return Math.floor(bestOf / 2) + 1;
}

export function PreMatchDialog({
  opponentName,
  stageLabel,
  bestOf,
  venue,
  rank,
  opponentRank,
  onStart,
  onClose,
}: {
  opponentName: string;
  stageLabel: string;
  bestOf: number;
  venue: string;
  rank: number;
  opponentRank: number;
  onStart: () => void;
  onClose: () => void;
}) {
  const ref = useRef<HTMLDialogElement>(null);

  useEffect(() => {
    ref.current?.showModal();
  }, []);

  return (
    <dialog
      ref={ref}
      onCancel={onClose}
      aria-labelledby="prematch-title"
      className="m-auto w-full max-w-md rounded-xl border border-line bg-surface p-0 text-text backdrop:bg-black/60"
    >
      <div className="space-y-6 p-6">
        <div>
          <p className="font-mono text-xs tracking-widest text-muted uppercase">{stageLabel}</p>
          <h2 id="prematch-title" className="mt-1 text-2xl font-black">
            vs {opponentName}
          </h2>
        </div>

        <dl className="grid grid-cols-2 gap-4 text-sm">
          <div>
            <dt className="text-muted">Format</dt>
            <dd className="font-bold">Bo{bestOf}</dd>
          </div>
          <div>
            <dt className="text-muted">Venue</dt>
            <dd className="font-bold">{venue}</dd>
          </div>
          <div>
            <dt className="text-muted">Peringkat kamu</dt>
            <dd className="font-bold">#{rank}</dd>
          </div>
          <div>
            <dt className="text-muted">Peringkat lawan</dt>
            <dd className="font-bold">#{opponentRank}</dd>
          </div>
        </dl>

        <p className="text-sm text-muted">
          Input hasil per game. Series selesai saat satu tim mencapai {winsNeeded(bestOf)} game menang.
        </p>

        <div className="flex justify-end gap-3">
          <button
            type="button"
            onClick={onClose}
            className="rounded-md border border-line px-4 py-2 text-muted transition-colors hover:text-text focus-visible:outline-2 focus-visible:outline-gold"
          >
            Batal
          </button>
          <button
            type="button"
            onClick={onStart}
            className="rounded-md bg-accent px-5 py-2 font-bold text-white transition-colors hover:bg-accent/85 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-gold"
          >
            Mulai Match
          </button>
        </div>
      </div>
    </dialog>
  );
}

function TeamLogo({ name, logoUrl }: { name: string; logoUrl?: string }) {
  if (logoUrl) {
    return (
      // eslint-disable-next-line @next/next/no-img-element
      <img src={logoUrl} alt="" className="size-10 shrink-0 rounded object-cover" />
    );
  }
  return (
    <span
      aria-hidden="true"
      className="flex size-10 shrink-0 items-center justify-center rounded bg-line text-sm font-bold"
    >
      {name.slice(0, 2).toUpperCase()}
    </span>
  );
}

// games[i] true berarti user menang game ke-i. Dikirim utuh ke Go, yang memvalidasi urutan dan panjang series.
export function MatchInput({
  userName,
  userLogoUrl,
  opponentName,
  opponentLogoUrl,
  bestOf,
  onSubmit,
  onBack,
}: {
  userName: string;
  userLogoUrl?: string;
  opponentName: string;
  opponentLogoUrl?: string;
  bestOf: number;
  onSubmit: (games: boolean[]) => void;
  onBack: () => void;
}) {
  const [games, setGames] = useState<boolean[]>([]);
  const userWins = games.filter(Boolean).length;
  const oppWins = games.length - userWins;
  const need = winsNeeded(bestOf);
  const decided = userWins === need || oppWins === need;
  const gameNumber = games.length + 1;

  return (
    <main className="mx-auto w-full max-w-3xl flex-1 space-y-8 px-6 py-10">
      <header>
        <p className="font-mono text-xs tracking-widest text-muted uppercase">
          Bo{bestOf} · Input hasil per game
        </p>
        <h1 className="mt-1 text-3xl font-black">
          {userName} vs {opponentName}
        </h1>
      </header>

      <section
        aria-live="polite"
        aria-label="Skor series"
        className="flex items-center justify-center gap-8 rounded-xl border border-line bg-surface p-8"
      >
        <span className="flex items-center gap-3 text-xl font-bold">
          <TeamLogo name={userName} logoUrl={userLogoUrl} />
          {userName}
        </span>
        <span className="font-mono text-5xl font-black tabular-nums">
          {userWins}–{oppWins}
        </span>
        <span className="flex items-center gap-3 text-xl font-bold">
          {opponentName}
          <TeamLogo name={opponentName} logoUrl={opponentLogoUrl} />
        </span>
      </section>

      {decided ? (
        <p className="text-center text-lg font-bold">
          {userWins > oppWins ? "Kamu menang series." : "Kamu kalah series."}
        </p>
      ) : (
        <div className="grid gap-4 sm:grid-cols-2">
          <button
            type="button"
            onClick={() => setGames([...games, true])}
            className="rounded-md bg-gold px-4 py-3 font-bold text-base transition-opacity hover:opacity-85 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-text"
          >
            Game {gameNumber}: {userName} menang
          </button>
          <button
            type="button"
            onClick={() => setGames([...games, false])}
            className="rounded-md border border-line bg-surface px-4 py-3 font-bold transition-colors hover:border-accent focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-gold"
          >
            Game {gameNumber}: {opponentName} menang
          </button>
        </div>
      )}

      {games.length > 0 && (
        <ol className="divide-y divide-line rounded-xl border border-line bg-surface text-sm">
          {games.map((userWon, i) => (
            <li key={i} className="flex justify-between px-4 py-2">
              <span>Game {i + 1}</span>
              <span className={userWon ? "font-bold text-gold" : "font-bold text-accent"}>
                {userWon ? userName : opponentName} menang
              </span>
            </li>
          ))}
        </ol>
      )}

      <div className="flex flex-wrap items-center justify-between gap-3">
        <button
          type="button"
          onClick={() => setGames(games.slice(0, -1))}
          disabled={games.length === 0}
          className="text-sm text-muted underline-offset-4 hover:underline disabled:opacity-40 disabled:no-underline"
        >
          Batalkan game terakhir
        </button>
        <div className="flex gap-3">
          <button
            type="button"
            onClick={onBack}
            className="rounded-md border border-line px-4 py-2 text-muted transition-colors hover:text-text"
          >
            Kembali
          </button>
          <button
            type="button"
            disabled={!decided}
            onClick={() => onSubmit(games)}
            className="rounded-md bg-accent px-5 py-2 font-bold text-white transition-colors hover:bg-accent/85 disabled:opacity-40"
          >
            Simpan Hasil
          </button>
        </div>
      </div>
    </main>
  );
}
