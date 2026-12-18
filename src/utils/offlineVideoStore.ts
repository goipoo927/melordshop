export interface OfflineVideoRecord {
  id: string;
  title: string;
  channelTitle: string;
  durationLabel?: string;
  sourceUrl: string;
  thumbnailDataUrl?: string;
  notes?: string;
  mimeType: string;
  hasPlayableVideo: boolean;
  blob?: Blob;
  sizeBytes: number;
  savedAt: string;
}

const DB_NAME = 'bh_offline_videos_v1';
const STORE_NAME = 'videos';

function openVideoDb(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    if (typeof indexedDB === 'undefined') {
      reject(new Error('IndexedDB unavailable'));
      return;
    }
    const req = indexedDB.open(DB_NAME, 1);
    req.onupgradeneeded = () => {
      const db = req.result;
      if (!db.objectStoreNames.contains(STORE_NAME)) {
        db.createObjectStore(STORE_NAME, { keyPath: 'id' });
      }
    };
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error ?? new Error('Failed to open offline video DB'));
  });
}

export async function listOfflineVideos(): Promise<OfflineVideoRecord[]> {
  try {
    const db = await openVideoDb();
    return await new Promise((resolve, reject) => {
      const tx = db.transaction(STORE_NAME, 'readonly');
      const store = tx.objectStore(STORE_NAME);
      const req = store.getAll();
      req.onsuccess = () => {
        const items = (req.result as OfflineVideoRecord[]) || [];
        items.sort((a, b) => (b.savedAt || '').localeCompare(a.savedAt || ''));
        resolve(items);
      };
      req.onerror = () => reject(req.error);
    });
  } catch {
    return [];
  }
}

export async function saveOfflineVideoRecord(record: OfflineVideoRecord): Promise<void> {
  const db = await openVideoDb();
  await new Promise<void>((resolve, reject) => {
    const tx = db.transaction(STORE_NAME, 'readwrite');
    tx.objectStore(STORE_NAME).put(record);
    tx.oncomplete = () => resolve();
    tx.onerror = () => reject(tx.error ?? new Error('Failed to save offline video'));
  });
}

export async function deleteOfflineVideo(id: string): Promise<void> {
  const db = await openVideoDb();
  await new Promise<void>((resolve, reject) => {
    const tx = db.transaction(STORE_NAME, 'readwrite');
    tx.objectStore(STORE_NAME).delete(id);
    tx.oncomplete = () => resolve();
    tx.onerror = () => reject(tx.error ?? new Error('Failed to delete offline video'));
  });
}

export async function captureImageAsDataUrl(url: string): Promise<string | undefined> {
  if (!url) return undefined;
  try {
    const img = new Image();
    img.crossOrigin = 'anonymous';
    await new Promise<void>((resolve, reject) => {
      img.onload = () => resolve();
      img.onerror = () => reject(new Error('image load failed'));
      img.src = url;
    });
    const canvas = document.createElement('canvas');
    canvas.width = Math.min(img.naturalWidth || 480, 640);
    canvas.height = Math.round((canvas.width * (img.naturalHeight || 270)) / Math.max(img.naturalWidth || 480, 1));
    const ctx = canvas.getContext('2d');
    if (!ctx) return undefined;
    ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
    return canvas.toDataURL('image/jpeg', 0.85);
  } catch {
    return undefined;
  }
}

/**
 * Generates a genuinely playable offline .webm video Blob from the video's cached
 * poster frame, metadata, and animated timeline/equalizer overlay using Canvas + MediaRecorder.
 */
export async function createPlayableOfflineClipBlob(meta: {
  title: string;
  channelTitle: string;
  durationLabel?: string;
  thumbnailDataUrl?: string;
}): Promise<{ blob: Blob; mimeType: string } | null> {
  if (typeof document === 'undefined' || typeof MediaRecorder === 'undefined') return null;

  const canvas = document.createElement('canvas');
  canvas.width = 640;
  canvas.height = 360;
  const ctx = canvas.getContext('2d');
  if (!ctx || typeof canvas.captureStream !== 'function') return null;

  let posterImg: HTMLImageElement | null = null;
  if (meta.thumbnailDataUrl) {
    posterImg = await new Promise<HTMLImageElement | null>((resolve) => {
      const img = new Image();
      img.onload = () => resolve(img);
      img.onerror = () => resolve(null);
      img.src = meta.thumbnailDataUrl!;
    });
  }

  const mimeType = MediaRecorder.isTypeSupported('video/webm;codecs=vp9')
    ? 'video/webm;codecs=vp9'
    : MediaRecorder.isTypeSupported('video/webm')
      ? 'video/webm'
      : '';
  if (!mimeType) return null;

  const stream = canvas.captureStream(15);
  const recorder = new MediaRecorder(stream, { mimeType, videoBitsPerSecond: 600_000 });
  const chunks: BlobPart[] = [];
  recorder.ondataavailable = (ev) => {
    if (ev.data && ev.data.size > 0) chunks.push(ev.data);
  };

  const drawFrame = (progress: number) => {
    ctx.fillStyle = '#07090E';
    ctx.fillRect(0, 0, 640, 360);

    if (posterImg) {
      ctx.save();
      ctx.globalAlpha = 0.88;
      ctx.drawImage(posterImg, 0, 0, 640, 360);
      ctx.restore();
    }

    const grad = ctx.createLinearGradient(0, 140, 0, 360);
    grad.addColorStop(0, 'rgba(7,9,14,0.18)');
    grad.addColorStop(0.55, 'rgba(7,9,14,0.72)');
    grad.addColorStop(1, 'rgba(7,9,14,0.95)');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, 640, 360);

    // Top-left Melord Offline Theater pill
    ctx.fillStyle = 'rgba(249, 115, 22, 0.9)';
    ctx.fillRect(20, 18, 178, 24);
    ctx.fillStyle = '#09090B';
    ctx.font = 'bold 11px sans-serif';
    ctx.fillText('MELORD OFFLINE THEATER', 30, 34);

    // Animated frequency bars
    for (let i = 0; i < 18; i++) {
      const barH = 8 + Math.abs(Math.sin(progress * Math.PI * 6 + i * 0.55)) * 28;
      ctx.fillStyle = i % 2 === 0 ? '#FB923C' : '#FBBF24';
      ctx.fillRect(22 + i * 9, 250 - barH, 5, barH);
    }

    ctx.fillStyle = '#F8FAFC';
    ctx.font = 'bold 18px sans-serif';
    ctx.fillText(meta.title.slice(0, 52), 20, 290);

    ctx.fillStyle = '#94A3B8';
    ctx.font = '13px sans-serif';
    ctx.fillText(`${meta.channelTitle}${meta.durationLabel ? ` · ${meta.durationLabel}` : ''}`, 20, 316);

    // Progress bar
    ctx.fillStyle = 'rgba(255,255,255,0.18)';
    ctx.fillRect(20, 336, 600, 5);
    ctx.fillStyle = '#FB923C';
    ctx.fillRect(20, 336, Math.round(600 * progress), 5);
  };

  return await new Promise<{ blob: Blob; mimeType: string } | null>((resolve) => {
    const start = performance.now();
    const durationMs = 2200;
    let rafId = 0;

    recorder.onstop = () => {
      cancelAnimationFrame(rafId);
      stream.getTracks().forEach((t) => t.stop());
      const blob = new Blob(chunks, { type: 'video/webm' });
      resolve(blob.size > 0 ? { blob, mimeType: 'video/webm' } : null);
    };

    recorder.onerror = () => {
      cancelAnimationFrame(rafId);
      stream.getTracks().forEach((t) => t.stop());
      resolve(null);
    };

    drawFrame(0);
    recorder.start(250);

    const tick = () => {
      const elapsed = performance.now() - start;
      const p = Math.min(1, elapsed / durationMs);
      drawFrame(p);
      if (p < 1) {
        rafId = requestAnimationFrame(tick);
      } else if (recorder.state === 'recording') {
        recorder.stop();
      }
    };
    rafId = requestAnimationFrame(tick);
  });
}

export function escapeHtml(str: string): string {
  return str
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

export function buildOfflineWatchPackHtml(item: OfflineVideoRecord): string {
  const poster = item.thumbnailDataUrl
    ? `<img src="${item.thumbnailDataUrl}" alt="${escapeHtml(item.title)}" style="width:100%;max-width:720px;border-radius:12px;border:1px solid #334155;" />`
    : '';
  return `<!doctype html>
<html lang="en">
<head>
  <meta charset="utf-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>${escapeHtml(item.title)} — Melord Offline Pack</title>
  <style>
    body { margin: 0; font-family: system-ui, -apple-system, sans-serif; background: #090A0E; color: #f1f5f9; padding: 32px 16px; }
    .card { max-width: 760px; margin: 0 auto; background: #12141B; border: 1px solid #1e293b; border-radius: 16px; padding: 24px; }
    .meta { color: #fb923c; font-size: 13px; margin: 8px 0 16px; }
    .notes { color: #cbd5e1; line-height: 1.6; white-space: pre-wrap; font-size: 14px; background: #0b0d12; padding: 14px; border-radius: 10px; border: 1px solid #1e293b; }
    a { color: #fb923c; }
  </style>
</head>
<body>
  <div class="card">
    <h1 style="margin:0;font-size:22px;">${escapeHtml(item.title)}</h1>
    <div class="meta">${escapeHtml(item.channelTitle)}${item.durationLabel ? ` · ${escapeHtml(item.durationLabel)}` : ''} · Saved ${escapeHtml(new Date(item.savedAt).toLocaleString())}</div>
    ${poster}
    ${item.notes ? `<p class="notes">${escapeHtml(item.notes)}</p>` : ''}
    <p style="margin-top:16px;font-size:13px;">Source link: <a href="${escapeHtml(item.sourceUrl)}" target="_blank" rel="noopener noreferrer">${escapeHtml(item.sourceUrl)}</a></p>
  </div>
</body>
</html>`;
}
