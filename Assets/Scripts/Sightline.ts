// Seat-by-seat lip visibility. Pure geometry, no Lens Studio imports, so it runs
// unchanged in a Lens and under `node --test`. Units: cm; x right, y up, z toward the reader.
export interface P3 { x: number; y: number; z: number }
export interface Guest { id: string; head: P3 }
/** Window in the wall plane z = wallZ. */
export interface WindowRect { x0: number; x1: number; y0: number; y1: number; wallZ: number }
export interface Room { guests: Guest[]; tableCentre: P3; window: WindowRect; blindDown: boolean }
export type Level = "clear" | "harder" | "no";
export type Reason = "" | "angled" | "profile" | "turned" | "backlit" | "blocked";
export interface Verdict { id: string; level: Level; reason: Reason; angle: number }

// Published result (abstract of Erber 1974): best at 0 or 45 degrees, 14-22 % lower at 90.
export const CLEAR_DEG = 45;
// Past 90 degrees the far side of the mouth is gone; 100 leaves room for rounding. My choice, not published.
export const TURNED_DEG = 100;
export const HEAD_RADIUS = 9; // about half an adult head breadth (default)

const sub = (a: P3, b: P3): P3 => ({ x: a.x - b.x, y: a.y - b.y, z: a.z - b.z });
const dot = (a: P3, b: P3): number => a.x * b.x + a.y * b.y + a.z * b.z;

/** Horizontal angle between where the guest faces (table centre) and the reader. */
export function viewAngle(g: Guest, reader: P3, centre: P3): number {
  const fx = centre.x - g.head.x, fz = centre.z - g.head.z;
  const dx = reader.x - g.head.x, dz = reader.z - g.head.z;
  return Math.abs(Math.atan2(fx * dz - fz * dx, fx * dx + fz * dz)) * 180 / Math.PI;
}
export function isBlocked(g: Guest, reader: P3, guests: Guest[]): boolean {
  const d = sub(g.head, reader), len2 = dot(d, d);
  if (len2 < 1) return false;
  return guests.some(o => {
    if (o.id === g.id) return false;
    const v = sub(o.head, reader), t = dot(v, d) / len2;
    if (t <= 0.02 || t >= 0.98) return false;
    const m = { x: v.x - t * d.x, y: v.y - t * d.y, z: v.z - t * d.z };
    return Math.sqrt(dot(m, m)) < HEAD_RADIUS;
  });
}
/** Does the sight line continue past the face into the open window? */
export function isBacklit(g: Guest, reader: P3, w: WindowRect): boolean {
  const dz = g.head.z - reader.z;
  if (Math.abs(dz) < 1e-6) return false;
  const t = (w.wallZ - reader.z) / dz;
  if (t <= 1) return false; // window is not behind the face
  const x = reader.x + (g.head.x - reader.x) * t, y = reader.y + (g.head.y - reader.y) * t;
  return x >= w.x0 && x <= w.x1 && y >= w.y0 && y <= w.y1;
}
export function judge(g: Guest, reader: P3, r: Room): Verdict {
  const angle = viewAngle(g, reader, r.tableCentre);
  const v = (level: Level, reason: Reason): Verdict => ({ id: g.id, level, reason, angle });
  if (isBlocked(g, reader, r.guests)) return v("no", "blocked");
  if (angle > TURNED_DEG) return v("no", "turned");
  if (!r.blindDown && isBacklit(g, reader, r.window)) return v("no", "backlit");
  if (angle <= CLEAR_DEG + 1e-6) return v("clear", "");
  return v("harder", angle >= 75 ? "profile" : "angled");
}
export const judgeAll = (reader: P3, r: Room): Verdict[] => r.guests.map(g => judge(g, reader, r));
export function tally(vs: Verdict[]): Record<Level, number> {
  const n: Record<Level, number> = { clear: 0, harder: 0, no: 0 };
  vs.forEach(v => { n[v.level]++; });
  return n;
}
