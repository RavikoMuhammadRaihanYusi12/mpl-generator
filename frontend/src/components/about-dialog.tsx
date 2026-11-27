"use client";

import { useEffect, useRef } from "react";
import { FaGithub, FaGlobe, FaInstagram, FaLinkedin } from "react-icons/fa";
import type { IconType } from "react-icons";
import { OpenURL } from "../../wailsjs/go/main/App";

// Daftar tautan harus sama dengan allowedURLs di app.go.
const LINKS: { label: string; url: string; icon: IconType }[] = [
  { label: "LinkedIn", url: "https://linkedin.com/in/ravikomuhammadraihanyusi", icon: FaLinkedin },
  { label: "Instagram", url: "https://www.instagram.com/ravikomuhammad/", icon: FaInstagram },
  { label: "GitHub", url: "https://github.com/RavikoMuhammadRaihanYusi12", icon: FaGithub },
  { label: "Website", url: "https://tinyurl.com/vikop5porto", icon: FaGlobe },
];

export default function AboutDialog({
  version,
  onClose,
}: {
  version: string;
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
      aria-labelledby="about-title"
      className="m-auto max-h-[85vh] w-full max-w-2xl overflow-y-auto rounded-xl border border-line bg-surface p-0 text-text backdrop:bg-black/60"
    >
      <div className="space-y-8 p-8">
        <section className="space-y-4 text-center">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src="/logos/mpl.png" alt="Logo MPL Indonesia" className="mx-auto h-20 w-auto" />
          <h2 id="about-title" className="text-2xl font-black">
            MPL ID Career &amp; Tournament Simulator
          </h2>
          <p className="text-sm leading-relaxed text-muted">
            Rasakan sensasi menjadi bagian dari liga esports Mobile Legends paling bergengsi lewat MPL ID Career &amp;
            Tournament Simulator. Bangun tim impianmu, taklukkan tim-tim raksasa MPL Indonesia dengan sistem
            pertandingan standar Liquipedia, dan rebut tiket kehormatan menuju panggung dunia M-Series. Aplikasi ini
            dibuat karena saya ingin seakan-akan saya ada dalam MPL dan memotivasi saya untuk bermain lebih jago dari
            sebelumnya.
          </p>
        </section>

        <hr className="border-line" />

        <section className="space-y-4">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src="/about/gue.jpg"
            alt="Raviko Muhammad Raihan Yusi"
            className="mx-auto size-40 rounded-full border border-line object-cover"
          />
          <p className="text-sm leading-relaxed text-muted">
            Aplikasi ini dikerjakan oleh Raviko Muhammad Raihan Yusi (@ravikomuhammad), fresh graduate Teknik
            Informatika yang hobi ngulik kode sekaligus main game. Daripada cuma sekadar membayangkan rasanya berlaga di
            panggung MPL, gua meracik aplikasi ini sendiri sebagai bentuk passion project—sekaligus penyemangat biar
            mainnya makin jago dari hari ke hari.
          </p>
        </section>

        <footer className="flex flex-wrap items-center justify-between gap-4 border-t border-line pt-6">
          <div className="flex gap-3">
            {LINKS.map(({ label, url, icon: Icon }) => (
              <button
                key={label}
                type="button"
                aria-label={label}
                title={label}
                onClick={() => {
                  OpenURL(url).catch((e) => console.error("OpenURL:", e));
                }}
                className="flex size-10 items-center justify-center rounded-md border border-line text-muted transition-colors hover:text-gold focus-visible:outline-2 focus-visible:outline-gold"
              >
                <Icon size={18} aria-hidden="true" />
              </button>
            ))}
          </div>
          <p className="font-mono text-xs text-muted">Versi {version}</p>
        </footer>

        <div className="flex justify-end">
          <button
            type="button"
            onClick={onClose}
            className="rounded-md bg-accent px-5 py-2 font-bold text-white transition-colors hover:bg-accent/85 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-gold"
          >
            Tutup
          </button>
        </div>
      </div>
    </dialog>
  );
}
