import type { main } from "../../wailsjs/go/models";

// Menjalankan panggilan binding Go dan menyimpan state terbaru. Mengembalikan false jika Go menolak.
export type RunFn = (p: Promise<main.State>) => Promise<boolean>;

export const PLAYOFF_CUTOFF = 6;
