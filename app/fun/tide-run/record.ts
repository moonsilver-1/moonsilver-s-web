export type Sample = [time: number, x: number, distance: number];
export type RecordRun = { total: number; samples: Sample[] };

const storageKey = "moonsilver.tide-run.course-1.best";
const escapeKey = "moonsilver.tide-run.escape-1.score";

export function readEscapeScore() {
  try {
    const score = Number(localStorage.getItem(escapeKey));
    return Number.isSafeInteger(score) && score > 0 ? score : 0;
  } catch { return 0; }
}

export function saveEscapeScore(score: number) {
  try { localStorage.setItem(escapeKey, String(score)); } catch { /* Retain the best in memory. */ }
}

export function readRecord(): RecordRun | null {
  try {
    const raw = JSON.parse(localStorage.getItem(storageKey) ?? "null");
    if (!raw || !Number.isFinite(raw.total) || raw.total <= 0 ||
        !Array.isArray(raw.samples) || raw.samples.length < 2 || raw.samples.length > 1600) return null;
    let lastTime = -1;
    for (const point of raw.samples) {
      if (!Array.isArray(point) || point.length !== 3 || !point.every(Number.isFinite) ||
          point[0] <= lastTime || Math.abs(point[1]) > 12.01 || point[2] < 0) return null;
      lastTime = point[0];
    }
    return raw;
  } catch {
    return null;
  }
}

export function saveRecord(record: RecordRun) {
  try { localStorage.setItem(storageKey, JSON.stringify(record)); } catch { /* Keep this session's record in memory. */ }
}

export function sampleAt(samples: Sample[], time: number) {
  if (time > samples[samples.length - 1][0]) return null;
  let lo = 0, hi = samples.length - 1;
  while (hi - lo > 1) {
    const mid = (lo + hi) >> 1;
    if (samples[mid][0] <= time) lo = mid;
    else hi = mid;
  }
  const a = samples[lo], b = samples[hi];
  const amount = Math.max(0, Math.min(1, (time - a[0]) / (b[0] - a[0])));
  return { x: a[1] + (b[1] - a[1]) * amount, distance: a[2] + (b[2] - a[2]) * amount };
}
