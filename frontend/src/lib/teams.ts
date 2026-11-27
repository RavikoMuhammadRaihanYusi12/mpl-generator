export const MAX_TEAM_NAME = 30;
export const MAX_LOGO_BYTES = 2 * 1024 * 1024;
export const LOGO_TYPES = ["image/png", "image/jpeg", "image/webp"];

// ponytail: validasi di klien untuk umpan balik cepat. Go memvalidasi ulang di CreateTeam.
export function validateTeamName(name: string): string | null {
  const trimmed = name.trim();
  if (trimmed.length === 0) return "Nama tim wajib diisi.";
  if (trimmed.length > MAX_TEAM_NAME) return `Maksimal ${MAX_TEAM_NAME} karakter.`;
  return null;
}

export function validateLogo(file: File): string | null {
  if (!LOGO_TYPES.includes(file.type)) return "Format harus PNG, JPG, atau WEBP.";
  if (file.size > MAX_LOGO_BYTES) return "Ukuran logo maksimal 2 MB.";
  return null;
}

export function readAsDataURL(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result));
    reader.onerror = () => reject(reader.error);
    reader.readAsDataURL(file);
  });
}
