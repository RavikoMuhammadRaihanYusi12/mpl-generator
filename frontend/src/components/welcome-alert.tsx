"use client";

import { useEffect, useRef } from "react";
import type { main } from "../../wailsjs/go/models";

// team kosong saat belum ada tim. Alert tetap menjelaskan aplikasi.
export default function WelcomeAlert({
  team,
  onClose,
}: {
  team?: main.Team;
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
      aria-labelledby="welcome-title"
      className="m-auto w-full max-w-lg rounded-xl border border-line bg-surface p-0 text-text backdrop:bg-black/60"
    >
      <div className="space-y-6 p-8">
        <div className="flex items-center gap-4">
          {team &&
            (team.logoUrl ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img src={team.logoUrl} alt="" className="size-16 shrink-0 rounded-md border border-line object-cover" />
            ) : (
              <span
                aria-hidden="true"
                className="flex size-16 shrink-0 items-center justify-center rounded-md border border-line bg-base text-xl font-black"
              >
                {team.name.slice(0, 2).toUpperCase()}
              </span>
            ))}
          <div>
            <p className="font-mono text-xs tracking-widest text-accent uppercase">Selamat Datang</p>
            <h2 id="welcome-title" className="text-2xl font-black">
              {team ? `${team.name} sudah terdaftar` : "MPL ID Career & Tournament Simulator"}
            </h2>
          </div>
        </div>

        <div className="space-y-3 text-sm text-muted">
          <p>
            MPL ID Career &amp; Tournament Simulator adalah simulasi karier tim esports Mobile Legends: Bang Bang di
            MPL Indonesia. Kamu memimpin timmu dari Regular Season sampai Playoffs.
          </p>
          <p>
            <span className="font-bold text-text">Input:</span> hasil tiap game di match kamu. Regular Season memakai
            Bo3, Upper Bracket memakai Bo5, dan Lower Final serta Grand Final memakai Bo7.
          </p>
          <p>
            <span className="font-bold text-text">Output:</span> klasemen, bracket playoff, statistik W-L dan Net Game
            Wins, serta tiket M-Series jika kamu lolos.
          </p>
          <p>Tujuanmu adalah slot M-Series. Pemenang Upper Final dan pemenang Lower Final lolos ke M-Series.</p>
        </div>

        <p className="text-lg font-bold">Selamat berjuang!</p>

        <div className="flex justify-end">
          <button
            type="button"
            onClick={onClose}
            className="rounded-md bg-accent px-5 py-2 font-bold text-white transition-colors hover:bg-accent/85 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-gold"
          >
            Lanjut
          </button>
        </div>
      </div>
    </dialog>
  );
}
