"use client";

import type { main } from "../../wailsjs/go/models";

// Layout 4 kolom, meniru bracket Liquipedia. Koordinat dalam piksel, kartu ukuran tetap.
const W = 256; // lebar kartu
const H = 108; // tinggi kartu: header 28 + dua baris tim 40 per baris
const GX = 88; // jarak antarkolom, tempat garis penghubung
const GY = 28; // jarak vertikal antarkartu di kolom yang sama
const PAD = 44; // ruang untuk judul kolom di atas
const ROW2 = H + GY; // baris kedua bracket atas
const MID = ROW2 / 2; // Upper Final di tengah dua semifinal
const LOW = ROW2 * 2 + 40; // baris lower bracket
const GF_Y = (MID + LOW) / 2; // Grand Final di antara Upper Final dan Lower Final

type Box = { c: number; y: number };

const BOX: Record<string, Box> = {
  PI2: { c: 0, y: 0 },
  PI1: { c: 0, y: ROW2 },
  US1: { c: 1, y: 0 },
  US2: { c: 1, y: ROW2 },
  UF: { c: 2, y: MID },
  LR1: { c: 0, y: LOW },
  LR2: { c: 1, y: LOW },
  LR3: { c: 2, y: LOW },
  LF: { c: 3, y: LOW },
  GF: { c: 3, y: GF_Y },
};

// Label dan format sesuai backend (season.go). Dipakai saat match belum terbentuk.
const INFO: Record<string, { label: string; bestOf: number }> = {
  PI1: { label: "Play-In 1", bestOf: 5 },
  PI2: { label: "Play-In 2", bestOf: 5 },
  US1: { label: "Upper Semifinal 1", bestOf: 5 },
  US2: { label: "Upper Semifinal 2", bestOf: 5 },
  UF: { label: "Upper Final", bestOf: 5 },
  LR1: { label: "Lower Round 1", bestOf: 5 },
  LR2: { label: "Lower Round 2", bestOf: 5 },
  LR3: { label: "Lower Round 3", bestOf: 5 },
  LF: { label: "Lower Final", bestOf: 7 },
  GF: { label: "Grand Final", bestOf: 7 },
};

// Garis dari pemenang (solid). Garis putus-putus untuk kalah dari Upper Final ke Lower Final.
// Kalah dari Round 1 dan Upper Semifinal masuk Lower Bracket. Itu ditulis di kartu, tidak digambar.
const EDGES: { from: string; to: string; dashed?: boolean }[] = [
  { from: "PI2", to: "US1" },
  { from: "PI1", to: "US2" },
  { from: "US1", to: "UF" },
  { from: "US2", to: "UF" },
  { from: "UF", to: "GF" },
  { from: "LF", to: "GF" },
  { from: "LR1", to: "LR2" },
  { from: "LR2", to: "LR3" },
  { from: "LR3", to: "LF" },
  { from: "UF", to: "LF", dashed: true },
];

const HEADERS = ["Round 1", "Round 2", "Upper Final · Lower Round 3", "Lower Final · Grand Final"];

function xOf(b: Box) {
  return b.c * (W + GX);
}

function yOf(b: Box) {
  return PAD + b.y;
}

function edgePath(a: Box, b: Box): string {
  if (a.c === b.c) {
    // Kolom sama: garis vertikal dari tepi tengah.
    const up = b.y < a.y;
    const x = xOf(a) + W / 2;
    const y1 = up ? yOf(a) : yOf(a) + H;
    const y2 = up ? yOf(b) + H : yOf(b);
    return `M${x} ${y1} V${y2}`;
  }
  const x1 = xOf(a) + W;
  const y1 = yOf(a) + H / 2;
  const x2 = xOf(b);
  const y2 = yOf(b) + H / 2;
  const mx = (x1 + x2) / 2;
  return `M${x1} ${y1} H${mx} V${y2} H${x2}`;
}

export default function Bracket({
  teams,
  matches,
  userId,
}: {
  teams: main.Team[];
  matches: main.Match[];
  userId: number;
}) {
  const bySlot = new Map(matches.filter((m) => m.slot).map((m) => [m.slot, m]));
  const width = 4 * W + 3 * GX;
  const height = PAD + LOW + H;

  return (
    <div className="overflow-x-auto">
      <div className="relative" style={{ width, height, minWidth: width }}>
        {HEADERS.map((title, c) => (
          <div
            key={title}
            style={{ left: c * (W + GX), top: 0, width: W, height: 28 }}
            className="absolute flex items-center justify-center rounded-md bg-base text-center text-[11px] font-semibold tracking-wider text-muted uppercase"
          >
            {title}
          </div>
        ))}

        <svg
          aria-hidden="true"
          className="pointer-events-none absolute top-0 left-0"
          width={width}
          height={height}
        >
          {EDGES.map((e) => (
            <path
              key={`${e.from}-${e.to}`}
              d={edgePath(BOX[e.from], BOX[e.to])}
              fill="none"
              className="stroke-line"
              strokeWidth={2}
              strokeDasharray={e.dashed ? "6 5" : undefined}
            />
          ))}
        </svg>

        {Object.entries(BOX).map(([slot, b]) => {
          const m = bySlot.get(slot);
          const info = INFO[slot];
          return (
            <div key={slot} className="absolute" style={{ left: xOf(b), top: yOf(b), width: W, height: H }}>
              <BracketCard
                label={info.label}
                bestOf={m?.bestOf ?? info.bestOf}
                match={m}
                teams={teams}
                userId={userId}
              />
            </div>
          );
        })}
      </div>
    </div>
  );
}

function BracketCard({
  label,
  bestOf,
  match,
  teams,
  userId,
}: {
  label: string;
  bestOf: number;
  match: main.Match | undefined;
  teams: main.Team[];
  userId: number;
}) {
  return (
    <article
      aria-label={`${label}, Bo${bestOf}`}
      className="h-full w-full overflow-hidden rounded-md border border-line bg-surface text-sm"
    >
      <div className="flex h-7 items-center justify-between border-b border-line bg-base px-3 text-xs text-muted">
        <span>{label}</span>
        <span>Bo{bestOf}</span>
      </div>
      {match ? (
        <>
          <TeamRow
            teamId={match.teamA}
            score={match.scoreA}
            completed={match.completed}
            won={match.completed && match.scoreA > match.scoreB}
            teams={teams}
            userId={userId}
          />
          <TeamRow
            teamId={match.teamB}
            score={match.scoreB}
            completed={match.completed}
            won={match.completed && match.scoreB > match.scoreA}
            teams={teams}
            userId={userId}
          />
        </>
      ) : (
        <>
          <p className="flex h-10 items-center px-3 text-muted">Menunggu</p>
          <p className="flex h-10 items-center border-t border-line/60 px-3 text-muted">Menunggu</p>
        </>
      )}
    </article>
  );
}

function TeamRow({
  teamId,
  score,
  completed,
  won,
  teams,
  userId,
}: {
  teamId: number;
  score: number;
  completed: boolean;
  won: boolean;
  teams: main.Team[];
  userId: number;
}) {
  const team = teams.find((t) => t.id === teamId);
  const isUser = teamId === userId;
  return (
    <div
      className={[
        "flex h-10 items-center justify-between gap-3 border-t border-line/60 px-3 first:border-t-0",
        won ? "font-bold text-text" : "text-muted",
        isUser ? "bg-accent/10" : "",
      ].join(" ")}
    >
      <span className="flex min-w-0 items-center gap-2">
        <TeamMark name={team?.name ?? "?"} logoUrl={team?.logoUrl ?? ""} />
        <span className="truncate">{team?.name ?? "TBD"}</span>
        {isUser && <span className="shrink-0 text-xs text-accent">(Kamu)</span>}
      </span>
      <span className={`font-mono tabular-nums ${won ? "text-gold" : ""}`}>{completed ? score : ""}</span>
    </div>
  );
}

function TeamMark({ name, logoUrl }: { name: string; logoUrl: string }) {
  if (logoUrl) {
    return (
      // eslint-disable-next-line @next/next/no-img-element
      <img src={logoUrl} alt="" className="size-6 shrink-0 rounded object-cover" />
    );
  }
  return (
    <span
      aria-hidden="true"
      className="flex size-6 shrink-0 items-center justify-center rounded bg-line text-[10px] font-bold"
    >
      {name.slice(0, 2).toUpperCase()}
    </span>
  );
}
