"use client";

import { useState } from "react";
import { readAsDataURL, validateLogo, validateTeamName } from "@/lib/teams";
import type { RunFn } from "@/lib/api";
import { AddTeam, DeleteTeam, StartSeason, UpdateTeam } from "../../wailsjs/go/main/App";
import type { main } from "../../wailsjs/go/models";

export const MAX_TEAMS = 8;

// Sebelum season dimulai, roster bisa diatur penuh. Setelahnya hanya nama dan logo yang bisa diedit.
export default function Roster({
  state,
  error,
  run,
  onBack,
}: {
  state: main.State;
  error: string | null;
  run: RunFn;
  onBack?: () => void;
}) {
  const [editingId, setEditingId] = useState<number | null>(null);
  const [adding, setAdding] = useState(false);
  const locked = state.phase !== "NONE";
  const count = state.teams.length;
  const full = count >= MAX_TEAMS;
  const ready = count === MAX_TEAMS;

  async function start() {
    await run(StartSeason());
  }

  async function remove(team: main.Team) {
    if (!window.confirm(`Hapus ${team.name} dari roster?`)) return;
    await run(DeleteTeam(team.id));
  }

  return (
    <main className="mx-auto w-full max-w-[1600px] flex-1 space-y-8 px-6 py-10 lg:px-10">
      <header className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <p className="font-mono text-xs tracking-widest text-muted uppercase">
            {locked ? `Season ${state.seasonNumber} · Manajemen Tim` : "Persiapan Season 1"}
          </p>
          <h1 className="text-3xl font-black">{locked ? "Tim Kamu" : "Atur Roster"}</h1>
          <p className="mt-1 text-sm text-muted">
            {locked
              ? "Roster terkunci sejak season dimulai. Nama dan logo masih bisa diedit."
              : `Roster ${count} / ${MAX_TEAMS} tim. Season dimulai saat roster tepat ${MAX_TEAMS} tim.`}
          </p>
        </div>
        <div className="flex gap-3">
          {onBack && (
            <button
              type="button"
              onClick={onBack}
              className="rounded-md border border-line px-4 py-3 text-muted transition-colors hover:text-text focus-visible:outline-2 focus-visible:outline-gold"
            >
              Kembali ke Dashboard
            </button>
          )}
          {!locked && (
            <button
              type="button"
              onClick={start}
              disabled={!ready}
              className="rounded-md bg-accent px-6 py-3 font-bold text-white transition-colors hover:bg-accent/85 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-gold disabled:opacity-40"
            >
              Mulai Season 1
            </button>
          )}
        </div>
      </header>

      {error && (
        <p role="alert" className="rounded-md border border-accent bg-accent/10 px-4 py-3 text-sm text-accent">
          {error}
        </p>
      )}

      <section className="rounded-xl border border-line bg-surface p-5">
        <ul className="divide-y divide-line">
          {state.teams.map((team) => (
            <li key={team.id} className="py-3">
              {editingId === team.id ? (
                <TeamForm
                  initialName={team.name}
                  submitLabel="Simpan"
                  onCancel={() => setEditingId(null)}
                  onSubmit={async (name, logo) => {
                    if (await run(UpdateTeam(team.id, name, logo))) setEditingId(null);
                  }}
                />
              ) : (
                <div className="flex items-center justify-between gap-4">
                  <span className="flex items-center gap-3">
                    <TeamMark name={team.name} logoUrl={team.logoUrl} />
                    <span className="font-bold">{team.name}</span>
                    {team.isUser && <span className="text-xs text-accent">(Kamu)</span>}
                  </span>
                  <span className="flex gap-2">
                    <button
                      type="button"
                      onClick={() => setEditingId(team.id)}
                      className="rounded-md border border-line px-3 py-1.5 text-sm text-muted transition-colors hover:text-text focus-visible:outline-2 focus-visible:outline-gold"
                    >
                      Edit
                    </button>
                    {!locked && !team.isUser && (
                      <button
                        type="button"
                        onClick={() => remove(team)}
                        className="rounded-md border border-line px-3 py-1.5 text-sm text-muted transition-colors hover:border-accent hover:text-accent focus-visible:outline-2 focus-visible:outline-gold"
                      >
                        Hapus
                      </button>
                    )}
                  </span>
                </div>
              )}
            </li>
          ))}
        </ul>
      </section>

      {!locked && (
        <section className="rounded-xl border border-line bg-surface p-5">
          {adding ? (
            <TeamForm
              initialName=""
              submitLabel="Tambah"
              onCancel={() => setAdding(false)}
              onSubmit={async (name, logo) => {
                if (await run(AddTeam(name, logo))) setAdding(false);
              }}
            />
          ) : (
            <button
              type="button"
              onClick={() => setAdding(true)}
              disabled={full}
              className="rounded-md border border-line px-4 py-2 font-bold transition-colors hover:border-accent focus-visible:outline-2 focus-visible:outline-gold disabled:opacity-40"
            >
              {full ? "Roster penuh" : "Tambah Tim"}
            </button>
          )}
        </section>
      )}
    </main>
  );
}

// Logo kosong berarti tidak diubah saat edit, atau tidak ada logo saat tambah.
function TeamForm({
  initialName,
  submitLabel,
  onSubmit,
  onCancel,
}: {
  initialName: string;
  submitLabel: string;
  onSubmit: (name: string, logoDataURL: string) => Promise<void>;
  onCancel: () => void;
}) {
  const [name, setName] = useState(initialName);
  const [logoFile, setLogoFile] = useState<File | null>(null);
  const [fieldError, setFieldError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  async function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const nameError = validateTeamName(name);
    const logoError = logoFile ? validateLogo(logoFile) : null;
    const err = nameError ?? logoError;
    if (err) {
      setFieldError(err);
      return;
    }
    setFieldError(null);
    setBusy(true);
    const logo = logoFile ? await readAsDataURL(logoFile) : "";
    await onSubmit(name.trim(), logo);
    setBusy(false);
  }

  return (
    <form onSubmit={handleSubmit} noValidate className="flex flex-wrap items-end gap-4">
      <div className="min-w-48 flex-1 space-y-2">
        <label htmlFor={`team-name-${submitLabel}-${initialName}`} className="block text-sm font-semibold">
          Nama Tim
        </label>
        <input
          id={`team-name-${submitLabel}-${initialName}`}
          type="text"
          value={name}
          maxLength={40}
          onChange={(e) => setName(e.target.value)}
          className="w-full rounded-md border border-line bg-base px-3 py-2 text-text placeholder:text-muted focus-visible:outline-2 focus-visible:outline-gold"
          placeholder="Contoh: Garuda Strike"
          autoComplete="off"
        />
      </div>
      <div className="space-y-2">
        <label className="block text-sm font-semibold">
          Logo <span className="text-muted">(opsional)</span>
        </label>
        <input
          type="file"
          accept="image/png,image/jpeg,image/webp"
          onChange={(e) => setLogoFile(e.target.files?.[0] ?? null)}
          className="text-sm text-muted file:mr-3 file:rounded-md file:border-0 file:bg-line file:px-3 file:py-2 file:text-text"
        />
      </div>
      <div className="flex gap-2">
        <button
          type="submit"
          disabled={busy}
          className="rounded-md bg-accent px-4 py-2 font-bold text-white transition-colors hover:bg-accent/85 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-gold disabled:opacity-40"
        >
          {busy ? "Menyimpan..." : submitLabel}
        </button>
        <button
          type="button"
          onClick={onCancel}
          className="rounded-md border border-line px-4 py-2 text-muted transition-colors hover:text-text focus-visible:outline-2 focus-visible:outline-gold"
        >
          Batal
        </button>
      </div>
      {fieldError && (
        <p role="alert" className="w-full text-sm text-accent">
          {fieldError}
        </p>
      )}
    </form>
  );
}

function TeamMark({ name, logoUrl }: { name: string; logoUrl: string }) {
  if (logoUrl) {
    return (
      // eslint-disable-next-line @next/next/no-img-element
      <img src={logoUrl} alt="" className="size-8 shrink-0 rounded object-cover" />
    );
  }
  return (
    <span
      aria-hidden="true"
      className="flex size-8 shrink-0 items-center justify-center rounded bg-line text-xs font-bold"
    >
      {name.slice(0, 2).toUpperCase()}
    </span>
  );
}
