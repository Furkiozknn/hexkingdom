// Sivri tepeli altıgen ızgara. Kenar e, x→z yönünde e*60 derecelik açıya bakar.
export const DIRS = [[1, 0], [0, 1], [-1, 1], [-1, 0], [0, -1], [1, -1]];
export const S3 = Math.sqrt(3);
export const key = (q, r) => q + ',' + r;
export const toWorld = (q, r) => ({ x: 2 * (q + r / 2), z: S3 * r });
export const dist = (a, b) => (Math.abs(a.q - b.q) + Math.abs(a.r - b.r) + Math.abs(a.q + a.r - b.q - b.r)) / 2;
export function fromWorld(x, z) {
  const r = z / S3, q = x / 2 - r / 2, s = -q - r;
  let rq = Math.round(q), rr = Math.round(r); const rs = Math.round(s);
  const dq = Math.abs(rq - q), dr = Math.abs(rr - r), ds = Math.abs(rs - s);
  if (dq > dr && dq > ds) rq = -rr - rs; else if (dr > ds) rr = -rq - rs;
  return { q: rq + 0, r: rr + 0 };
}
