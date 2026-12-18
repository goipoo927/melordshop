export function sanitizeSvgMarkup(rawSvg: string): string {
  if (!rawSvg || !rawSvg.includes('<svg')) {
    return '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 320 220"><rect width="320" height="220" rx="12" fill="#1e293b"/><circle cx="160" cy="110" r="46" fill="#38bdf8" opacity="0.8"/><text x="160" y="116" text-anchor="middle" fill="#ffffff" font-family="sans-serif" font-size="14">Specimen Preview</text></svg>';
  }

  let cleaned = rawSvg
    .replace(/<script[\s\S]*?>[\s\S]*?<\/script>/gi, '')
    .replace(/<foreignObject[\s\S]*?>[\s\S]*?<\/foreignObject>/gi, '')
    .replace(/\son[a-z]+\s*=\s*("[^"]*"|'[^']*'|[^\s>]+)/gi, '')
    .replace(/javascript:/gi, '')
    .trim();

  const svgStart = cleaned.indexOf('<svg');
  const svgEnd = cleaned.lastIndexOf('</svg>');
  if (svgStart !== -1 && svgEnd !== -1) {
    cleaned = cleaned.slice(svgStart, svgEnd + 6);
  }
  if (!cleaned.includes('xmlns=')) {
    cleaned = cleaned.replace('<svg', '<svg xmlns="http://www.w3.org/2000/svg"');
  }
  return cleaned;
}

export function svgToDataUrl(rawSvg: string): string {
  return `data:image/svg+xml;charset=utf-8,${encodeURIComponent(sanitizeSvgMarkup(rawSvg))}`;
}
