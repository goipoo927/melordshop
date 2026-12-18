export function computeAspectResize(
  origWidth: number,
  origHeight: number,
  targetWidth: number | null,
  targetHeight: number | null,
  lockAspect: boolean
): { width: number; height: number } {
  const safeW = Math.max(1, Math.round(origWidth));
  const safeH = Math.max(1, Math.round(origHeight));
  const ratio = safeW / safeH;

  if (targetWidth && (!lockAspect || !targetHeight)) {
    const w = Math.max(1, Math.round(targetWidth));
    const h = lockAspect ? Math.max(1, Math.round(w / ratio)) : safeH;
    return { width: w, height: h };
  }
  if (targetHeight && !targetWidth) {
    const h = Math.max(1, Math.round(targetHeight));
    const w = lockAspect ? Math.max(1, Math.round(h * ratio)) : safeW;
    return { width: w, height: h };
  }
  return {
    width: Math.max(1, Math.round(targetWidth ?? safeW)),
    height: Math.max(1, Math.round(targetHeight ?? safeH)),
  };
}

export function rgbColorDistance(
  r1: number,
  g1: number,
  b1: number,
  r2: number,
  g2: number,
  b2: number
): number {
  const dr = r1 - r2;
  const dg = g1 - g2;
  const db = b1 - b2;
  return Math.sqrt(dr * dr + dg * dg + db * db);
}

const ASCII_RAMP = '@%#*+=-:. ';

export function luminanceToAsciiChar(r: number, g: number, b: number): string {
  const lum = (0.299 * r + 0.587 * g + 0.114 * b) / 255;
  const idx = Math.min(ASCII_RAMP.length - 1, Math.max(0, Math.floor(lum * (ASCII_RAMP.length - 1))));
  return ASCII_RAMP[idx];
}

export function formatBytes(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
}
