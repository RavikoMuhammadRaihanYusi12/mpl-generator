"use client";

import { useEffect, useMemo, useState, type ReactNode } from "react";
import Dashboard from "@/components/dashboard";
import PlayoffView from "@/components/playoff-view";
import Roster from "@/components/roster";
import Screen from "@/components/screen";
import SeasonHistory from "@/components/season-history";
import WelcomeAlert from "@/components/welcome-alert";
import { readAsDataURL, validateLogo, validateTeamName } from "@/lib/teams";
import { CreateTeam, GetState } from "../../wailsjs/go/main/App";
import type { main } from "../../wailsjs/go/models";

type Step = "welcome" | "onboarding" | "ready";
type View = "dashboard" | "playoffs" | "history" | "teams";

export default function Home() {
  const [step, setStep] = useState<Step>("welcome");
  const [view, setView] = useState<View>("dashboard");
  const [state, setState] = useState<main.State | null>(null);
  const [error, setError] = useState<string | null>(null);
  // Alert sambutan muncul setiap aplikasi dibuka, setelah state awal dimuat.
  const [showWelcome, setShowWelcome] = useState(false);

  useEffect(() => {
    GetState()
      .then((st) => {
        setState(st);
        if (st.teams.length > 0) setStep("ready");
        setShowWelcome(true);
      })
      .catch((e) => console.error("GetState:", e));
  }, []);

  // Semua panggilan binding lewat sini: sukses menyimpan state, gagal menampilkan pesan.
  async function run(p: Promise<main.State>): Promise<boolean> {
    try {
      setState(await p);
      setError(null);
      return true;
    } catch (e) {
      setError(String(e));
      return false;
    }
  }

  async function createTeam(name: string, logo: string) {
    if (await run(CreateTeam(name, logo))) setStep("ready");
  }

  const userTeam = state?.teams.find((t) => t.isUser);

  function renderScreen(): ReactNode {
    if (step === "welcome" || !state) {
      return (
        <Screen screenKey="welcome">
          <Welcome onStart={() => setStep("onboarding")} />
        </Screen>
      );
    }

    if (step === "onboarding") {
      return (
        <Screen screenKey="onboarding">
          <Onboarding error={error} onDone={createTeam} />
        </Screen>
      );
    }

    if (state.phase === "NONE") {
      return (
        <Screen screenKey="roster">
          <Roster state={state} error={error} run={run} />
        </Screen>
      );
    }

    if (view === "history") {
      return (
        <Screen screenKey="history">
          <SeasonHistory onBack={() => setView("dashboard")} />
        </Screen>
      );
    }

    if (view === "teams") {
      return (
        <Screen screenKey="teams">
          <Roster state={state} error={error} run={run} onBack={() => setView("dashboard")} />
        </Screen>
      );
    }

    if (view === "playoffs" && state.phase !== "REGULAR") {
      return (
        <Screen screenKey="playoffs">
          <PlayoffView state={state} error={error} run={run} onBack={() => setView("dashboard")} />
        </Screen>
      );
    }

    return (
      <Screen screenKey="dashboard">
        <Dashboard
          state={state}
          error={error}
          run={run}
          onOpenPlayoffs={() => setView("playoffs")}
          onOpenHistory={() => setView("history")}
          onOpenTeams={() => setView("teams")}
        />
      </Screen>
    );
  }

  // Alert ada di luar Screen agar tidak muncul lagi setiap layar berganti.
  return (
    <>
      {renderScreen()}
      {showWelcome && <WelcomeAlert team={userTeam} onClose={() => setShowWelcome(false)} />}
    </>
  );
}

function Welcome({ onStart }: { onStart: () => void }) {
  return (
    <main className="flex flex-1 flex-col items-center justify-center gap-8 px-6 text-center">
      <p className="font-mono text-sm tracking-[0.3em] text-accent uppercase">MPL ID Season</p>
      <h1 className="text-5xl font-black tracking-tight md:text-6xl">
        Bangun Karier <span className="text-gold">Esports</span> Kamu
      </h1>
      <p className="max-w-xl text-lg text-muted">
        Pimpin timmu dari Regular Season sampai Playoffs, lalu raih tiket M-Series.
      </p>
      <button
        type="button"
        onClick={onStart}
        className="rounded-md bg-accent px-8 py-3 font-bold text-white transition-colors hover:bg-accent/85 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-gold"
      >
        Mulai
      </button>
    </main>
  );
}

function Onboarding({
  error,
  onDone,
}: {
  error: string | null;
  onDone: (name: string, logoDataURL: string) => Promise<void>;
}) {
  const [name, setName] = useState("");
  const [logoFile, setLogoFile] = useState<File | null>(null);
  const [fieldError, setFieldError] = useState<{ name?: string; logo?: string }>({});
  const [busy, setBusy] = useState(false);

  // ponytail: blob URL preview tidak di-revoke. Bocor satu URL per logo dipilih, tidak berpengaruh pada data.
  const logoPreview = useMemo(
    () => (logoFile ? URL.createObjectURL(logoFile) : null),
    [logoFile],
  );

  function handleLogo(file: File | undefined) {
    if (!file) return;
    const err = validateLogo(file);
    setFieldError((prev) => ({ ...prev, logo: err ?? undefined }));
    if (!err) setLogoFile(file);
  }

  async function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const nameError = validateTeamName(name);
    setFieldError((prev) => ({ ...prev, name: nameError ?? undefined }));
    if (nameError) return;
    setBusy(true);
    const logo = logoFile ? await readAsDataURL(logoFile) : "";
    await onDone(name.trim(), logo);
    setBusy(false);
  }

  return (
    <main className="flex flex-1 flex-col items-center justify-center px-6">
      <form
        onSubmit={handleSubmit}
        noValidate
        className="w-full max-w-md space-y-6 rounded-xl border border-line bg-surface p-8"
      >
        <div>
          <h2 className="text-2xl font-bold">Buat Tim Kamu</h2>
          <p className="mt-1 text-sm text-muted">Tim ini akan bertanding bersama 7 tim MPL ID lainnya.</p>
        </div>

        {error && (
          <p role="alert" className="text-sm text-accent">
            {error}
          </p>
        )}

        <div className="space-y-2">
          <label htmlFor="team-name" className="block text-sm font-semibold">
            Nama Tim <span className="text-accent">*</span>
          </label>
          <input
            id="team-name"
            type="text"
            value={name}
            maxLength={40}
            onChange={(e) => setName(e.target.value)}
            aria-invalid={Boolean(fieldError.name)}
            aria-describedby={fieldError.name ? "team-name-error" : undefined}
            className="w-full rounded-md border border-line bg-base px-3 py-2 text-text placeholder:text-muted focus-visible:outline-2 focus-visible:outline-gold"
            placeholder="Contoh: Garuda Strike"
            autoComplete="off"
          />
          {fieldError.name && (
            <p id="team-name-error" role="alert" className="text-sm text-accent">
              {fieldError.name}
            </p>
          )}
        </div>

        <div className="space-y-2">
          <label htmlFor="team-logo" className="block text-sm font-semibold">
            Logo Tim <span className="text-muted">(opsional)</span>
          </label>
          <div className="flex items-center gap-4">
            <div className="flex size-16 shrink-0 items-center justify-center overflow-hidden rounded-md border border-line bg-base">
              {logoPreview ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img src={logoPreview} alt="Pratinjau logo tim" className="size-full object-cover" />
              ) : (
                <span className="text-xs text-muted">Kosong</span>
              )}
            </div>
            <input
              id="team-logo"
              type="file"
              accept="image/png,image/jpeg,image/webp"
              aria-invalid={Boolean(fieldError.logo)}
              aria-describedby={fieldError.logo ? "team-logo-error" : undefined}
              onChange={(e) => handleLogo(e.target.files?.[0])}
              className="text-sm text-muted file:mr-3 file:rounded-md file:border-0 file:bg-line file:px-3 file:py-2 file:text-text"
            />
          </div>
          {fieldError.logo && (
            <p id="team-logo-error" role="alert" className="text-sm text-accent">
              {fieldError.logo}
            </p>
          )}
        </div>

        <button
          type="submit"
          disabled={busy}
          className="w-full rounded-md bg-accent px-4 py-3 font-bold text-white transition-colors hover:bg-accent/85 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-gold disabled:opacity-40"
        >
          {busy ? "Menyimpan..." : "Lanjut"}
        </button>
      </form>
    </main>
  );
}
