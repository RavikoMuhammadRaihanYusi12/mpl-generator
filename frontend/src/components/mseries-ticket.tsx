"use client";

import { motion, useReducedMotion } from "framer-motion";
import type { main } from "../../wailsjs/go/models";

// Singkatan nama tim untuk tiket. Kunci huruf kecil. Nama yang tidak ada di daftar dipakai apa adanya.
const ABBREV: Record<string, string> = {
  "res clandestin": "RC",
  evos: "Evos",
  "evos id": "Evos",
  onic: "ONIC",
  "onic id": "ONIC",
  "team vitality": "VIT",
  "team falcon": "FLCN",
  "team falcons": "FLCN",
  "team liquid id": "TLID",
  "team liquid": "TLID",
  "geek fam": "GEEK",
  "geek fam id": "GEEK",
  "alter ego": "AE",
};

function ticketName(name: string): string {
  return ABBREV[name.trim().toLowerCase()] ?? name;
}

// Satu tiket. Penutupan dan urutan animasi masuk diatur modal di playoff-view.
// Template dari assets/ticket.png, disalin ke public/tickets/ticket.png.
// Posisi dalam persen dari lebar dan tinggi gambar. Ukuran teks dalam cqw, mengikuti lebar tiket.
export default function MSeriesTicket({ team, delay = 0 }: { team: main.Team; delay?: number }) {
  const reduce = useReducedMotion();
  const label = ticketName(team.name);

  return (
    <motion.figure
      aria-label={`Tiket M-Series ${team.name}`}
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      transition={{ duration: reduce ? 0 : 0.6, ease: "easeOut", delay: reduce ? 0 : delay }}
      className="relative w-full"
    >
      <div className="relative w-full" style={{ aspectRatio: "2000 / 317", containerType: "inline-size" }}>
        <img src="/tickets/ticket.png" alt="" className="absolute inset-0 size-full select-none" draggable={false} />

        {/* Nama tim di area tengah yang kosong pada template. */}
        <div className="absolute inset-y-0 left-[20%] flex w-[60%] items-center justify-center text-center">
          <span
            className="leading-none font-black text-[#0d0d0d] uppercase"
            style={{ fontFamily: "var(--font-cinzel), serif", fontSize: "6cqw" }}
          >
            {label}
          </span>
        </div>

        {/* Logo tim di kotak kosong sebelah kanan. */}
        <div className="absolute top-[13%] left-[84.5%] flex h-[74%] w-[11.2%] items-center justify-center overflow-hidden">
          {team.logoUrl ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img src={team.logoUrl} alt={`Logo ${team.name}`} className="size-full object-contain" />
          ) : (
            <span
              aria-hidden="true"
              className="flex size-full items-center justify-center font-black text-[#0d0d0d]"
              style={{ fontFamily: "var(--font-cinzel), serif", fontSize: "3.5cqw" }}
            >
              {label.slice(0, 3).toUpperCase()}
            </span>
          )}
        </div>
      </div>
    </motion.figure>
  );
}
