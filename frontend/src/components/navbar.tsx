"use client";

import { useEffect, useState } from "react";
import AboutDialog from "@/components/about-dialog";
import { GetVersion, Quit, ToggleFullscreen } from "../../wailsjs/go/main/App";

export default function Navbar() {
  const [showAbout, setShowAbout] = useState(false);
  const [version, setVersion] = useState("");

  useEffect(() => {
    GetVersion()
      .then(setVersion)
      .catch((e) => console.error("GetVersion:", e));
  }, []);

  return (
    <header className="border-b border-line bg-surface">
      <div className="mx-auto flex h-14 w-full max-w-[1600px] items-center gap-3 px-6 lg:px-10">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src="/logos/mpl.png" alt="" className="h-8 w-auto" />
        <span className="flex-1 text-sm font-bold tracking-wide">MPL ID Career &amp; Tournament Simulator</span>
        <button
          type="button"
          onClick={() => setShowAbout(true)}
          className="rounded-md border border-line px-3 py-1.5 text-sm text-muted transition-colors hover:text-text focus-visible:outline-2 focus-visible:outline-gold"
        >
          Tentang
        </button>
        <button
          type="button"
          onClick={() => ToggleFullscreen()}
          className="rounded-md border border-line px-3 py-1.5 text-sm text-muted transition-colors hover:text-text focus-visible:outline-2 focus-visible:outline-gold"
        >
          Layar Penuh
        </button>
        <button
          type="button"
          onClick={() => Quit()}
          className="rounded-md border border-line px-3 py-1.5 text-sm text-muted transition-colors hover:border-accent hover:text-accent focus-visible:outline-2 focus-visible:outline-gold"
        >
          Keluar
        </button>
      </div>
      {showAbout && <AboutDialog version={version} onClose={() => setShowAbout(false)} />}
    </header>
  );
}
