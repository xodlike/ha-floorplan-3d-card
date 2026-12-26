var pt = Object.defineProperty;
var ft = (i, n, t) => n in i ? pt(i, n, { enumerable: !0, configurable: !0, writable: !0, value: t }) : i[n] = t;
var E = (i, n, t) => ft(i, typeof n != "symbol" ? n + "" : n, t);
const Y = {
  rotation: -9,
  tilt: 46,
  wall_height: 28,
  lower_offset: 46
}, J = 1e-6;
function at(i) {
  return `${Math.round(i[0] * 1e3) / 1e3},${Math.round(i[1] * 1e3) / 1e3}`;
}
function ht(i) {
  let n = 0, t = 0, o = 0;
  const a = i.length;
  for (let c = 0; c < a; c++) {
    const [d, l] = i[c], [h, m] = i[(c + 1) % a], p = d * m - h * l;
    n += p, t += (d + h) * p, o += (l + m) * p;
  }
  if (n /= 2, Math.abs(n) < J) {
    const c = i.reduce((d, l) => [d[0] + l[0], d[1] + l[1]], [0, 0]);
    return [c[0] / Math.max(1, a), c[1] / Math.max(1, a)];
  }
  return [t / (6 * n), o / (6 * n)];
}
function ot(i, n, t) {
  const o = t[0] - n[0], a = t[1] - n[1], c = o * o + a * a;
  if (c < J) return null;
  const d = o * (i[1] - n[1]) - a * (i[0] - n[0]);
  if (Math.abs(d) > 1e-4 * Math.sqrt(c)) return null;
  const l = ((i[0] - n[0]) * o + (i[1] - n[1]) * a) / c;
  return l > J && l < 1 - J ? l : null;
}
function ut(i, n, t = [], o = [], a = [], c = [], d = []) {
  const l = /* @__PURE__ */ new Map();
  for (const f of t)
    l.set([...f.rooms].sort().join("|"), f.kind);
  const h = [];
  for (const f of i)
    for (const b of f.polygon) h.push(b);
  const m = /* @__PURE__ */ new Map();
  for (const f of i) {
    const b = f.polygon.length;
    for (let s = 0; s < b; s++) {
      const u = f.polygon[s], w = f.polygon[(s + 1) % b], L = [0, 1];
      for (const x of h) {
        const y = ot(x, u, w);
        y !== null && L.push(y);
      }
      L.sort((x, y) => x - y);
      for (let x = 0; x < L.length - 1; x++) {
        if (L[x + 1] - L[x] < J) continue;
        const y = [u[0] + (w[0] - u[0]) * L[x], u[1] + (w[1] - u[1]) * L[x]], H = [
          u[0] + (w[0] - u[0]) * L[x + 1],
          u[1] + (w[1] - u[1]) * L[x + 1]
        ], e = [at(y), at(H)].sort().join("|");
        let g = m.get(e);
        g || (g = { a: y, b: H, rooms: [] }, m.set(e, g)), g.rooms.push(f);
      }
    }
  }
  let p = [];
  for (const f of m.values()) {
    const b = f.rooms.map((x) => x.id).sort();
    let s = "wall";
    b.length === 2 && (s = l.get(b.join("|")) ?? "wall");
    const u = [(f.a[0] + f.b[0]) / 2, (f.a[1] + f.b[1]) / 2];
    for (const x of o)
      ot(u, x.a, x.b) !== null && (s = x.kind);
    const w = f.rooms.map((x) => (x.level ?? 0) * n), L = f.rooms.length === 1 && !!f.rooms[0].outdoor;
    p.push({
      a: f.a,
      b: f.b,
      kind: L ? "rail" : s,
      zlo: Math.min(...w),
      zhiBase: Math.max(...w),
      rooms: b
    });
  }
  const j = [
    ...a,
    ...d.map((f) => f.segment),
    ...c.filter((f) => f.kind !== "window").map((f) => f.segment)
  ];
  for (const [f, b] of j) {
    const s = [];
    for (const u of p) {
      const w = ot(f, u.a, u.b), L = ot(b, u.a, u.b);
      if (w === null || L === null) {
        s.push(u);
        continue;
      }
      const x = Math.min(w, L), y = Math.max(w, L), H = (e) => [
        u.a[0] + (u.b[0] - u.a[0]) * e,
        u.a[1] + (u.b[1] - u.a[1]) * e
      ];
      s.push({ ...u, b: H(x) }), s.push({ ...u, a: H(y) });
    }
    p = s;
  }
  return p;
}
function gt(i, n = {}, t = 388, o = 6) {
  const a = n.rotation ?? Y.rotation, c = n.tilt ?? Y.tilt, d = n.wall_height ?? Y.wall_height, l = n.lower_offset ?? Y.lower_offset;
  let h = 0, m = 0, p = 0;
  for (const R of i)
    for (const T of R.polygon)
      h += T[0], m += T[1], p++;
  const j = p > 0 ? h / p : 0, f = p > 0 ? m / p : 0, b = a * Math.PI / 180, s = c * Math.PI / 180, u = Math.cos(b), w = Math.sin(b), L = Math.cos(s), x = Math.sin(s), y = (R, T, V = 0) => {
    const Z = R - j, _ = T - f, B = Z * u - _ * w, U = Z * w + _ * u;
    return [B, U * L - V * x, U * x + V * L];
  };
  let H = 1 / 0, e = -1 / 0, g = 1 / 0, $ = -1 / 0;
  for (const R of i) {
    const T = (R.level ?? 0) * l;
    for (const V of R.polygon)
      for (const Z of [T, T + d]) {
        const _ = y(V[0], V[1], Z);
        _[0] < H && (H = _[0]), _[0] > e && (e = _[0]), _[1] < g && (g = _[1]), _[1] > $ && ($ = _[1]);
      }
  }
  const k = Math.max(1, e - H), M = Math.max(1, $ - g), v = t / k;
  return {
    project: y,
    screen: (R, T, V = 0) => {
      const Z = y(R, T, V);
      return [(Z[0] - H) * v + o, (Z[1] - g) * v + o, Z[2]];
    },
    width: t + o * 2,
    height: M * v + o * 2 + 4,
    scale: v,
    tiltRad: s
  };
}
var mt = "M19,7H11V14H3V5H1V20H3V17H21V20H23V11A4,4 0 0,0 19,7M7,13A3,3 0 0,0 10,10A3,3 0 0,0 7,7A3,3 0 0,0 4,10A3,3 0 0,0 7,13Z", yt = "M5,11L6.5,6.5H17.5L19,11M17.5,16A1.5,1.5 0 0,1 16,14.5A1.5,1.5 0 0,1 17.5,13A1.5,1.5 0 0,1 19,14.5A1.5,1.5 0 0,1 17.5,16M6.5,16A1.5,1.5 0 0,1 5,14.5A1.5,1.5 0 0,1 6.5,13A1.5,1.5 0 0,1 8,14.5A1.5,1.5 0 0,1 6.5,16M18.92,6C18.72,5.42 18.16,5 17.5,5H6.5C5.84,5 5.28,5.42 5.08,6L3,12V20A1,1 0 0,0 4,21H5A1,1 0 0,0 6,20V19H18V20A1,1 0 0,0 19,21H20A1,1 0 0,0 21,20V12L18.92,6Z", $t = "M18.92 2C18.72 1.42 18.16 1 17.5 1H6.5C5.84 1 5.29 1.42 5.08 2L3 8V16C3 16.55 3.45 17 4 17H5C5.55 17 6 16.55 6 16V15H18V16C18 16.55 18.45 17 19 17H20C20.55 17 21 16.55 21 16V8L18.92 2M6.5 12C5.67 12 5 11.33 5 10.5S5.67 9 6.5 9 8 9.67 8 10.5 7.33 12 6.5 12M17.5 12C16.67 12 16 11.33 16 10.5S16.67 9 17.5 9 19 9.67 19 10.5 18.33 12 17.5 12M5 7L6.5 2.5H17.5L19 7H5M7 20H11V18L17 21H13V23L7 20Z", vt = "M18.33 7.78A1 1 0 0 0 16.66 8.89A2 2 0 1 1 13 10V7.82A3 3 0 1 0 11 7.82V10A2 2 0 1 1 7.34 8.89A1 1 0 1 0 5.67 7.78A4 4 0 0 0 11 13.46V20A2 2 0 0 0 9 22H15A2 2 0 0 0 13 20V13.46A4 4 0 0 0 18.33 7.78M12 4A1 1 0 1 1 11 5A1 1 0 0 1 12 4Z", bt = "M3 6H21C21.55 6 22 6.45 22 7C22 7.55 21.55 8 21 8V19H19V17H15V19H13V8H5V19H3V8C2.45 8 2 7.55 2 7C2 6.45 2.45 6 3 6M16 10.5V11H18V10.5C18 10.22 17.78 10 17.5 10H16.5C16.22 10 16 10.22 16 10.5M16 14.5V15H18V14.5C18 14.22 17.78 14 17.5 14H16.5C16.22 14 16 14.22 16 14.5Z", xt = "M8,3C6.89,3 6,3.89 6,5V21H18V5C18,3.89 17.11,3 16,3H8M8,5H16V19H8V5M13,11V13H15V11H13Z", _t = "M12,3C10.89,3 10,3.89 10,5H3V19H2V21H22V19H21V5C21,3.89 20.11,3 19,3H12M12,5H19V19H12V5M5,11H7V13H5V11Z", wt = "M3,13A9,9 0 0,0 12,22C12,17 7.97,13 3,13M12,5.5A2.5,2.5 0 0,1 14.5,8A2.5,2.5 0 0,1 12,10.5A2.5,2.5 0 0,1 9.5,8A2.5,2.5 0 0,1 12,5.5M5.6,10.25A2.5,2.5 0 0,0 8.1,12.75C8.63,12.75 9.12,12.58 9.5,12.31C9.5,12.37 9.5,12.43 9.5,12.5A2.5,2.5 0 0,0 12,15A2.5,2.5 0 0,0 14.5,12.5C14.5,12.43 14.5,12.37 14.5,12.31C14.88,12.58 15.37,12.75 15.9,12.75C17.28,12.75 18.4,11.63 18.4,10.25C18.4,9.25 17.81,8.4 16.97,8C17.81,7.6 18.4,6.74 18.4,5.75C18.4,4.37 17.28,3.25 15.9,3.25C15.37,3.25 14.88,3.41 14.5,3.69C14.5,3.63 14.5,3.56 14.5,3.5A2.5,2.5 0 0,0 12,1A2.5,2.5 0 0,0 9.5,3.5C9.5,3.56 9.5,3.63 9.5,3.69C9.12,3.41 8.63,3.25 8.1,3.25A2.5,2.5 0 0,0 5.6,5.75C5.6,6.74 6.19,7.6 7.03,8C6.19,8.4 5.6,9.25 5.6,10.25M12,22A9,9 0 0,0 21,13C16,13 12,17 12,22Z", Ht = "M19,20H17V11H7V20H5V9L12,5L19,9V20M8,12H16V14H8V12M8,15H16V17H8V15M16,18V20H8V18H16Z", Vt = "M19,20H17V11H7V20H5V9L12,5L19,9V20M8,12H16V14H8V12Z", kt = "M12 4A3.5 3.5 0 0 0 8.5 7.5H10.5A1.5 1.5 0 0 1 12 6A1.5 1.5 0 0 1 13.5 7.5A1.5 1.5 0 0 1 12 9C11.45 9 11 9.45 11 10V11.75L2.4 18.2A1 1 0 0 0 3 20H21A1 1 0 0 0 21.6 18.2L13 11.75V10.85A3.5 3.5 0 0 0 15.5 7.5A3.5 3.5 0 0 0 12 4M12 13.5L18 18H6Z", Mt = "M11,18H13V16H11V18M12,2A10,10 0 0,0 2,12A10,10 0 0,0 12,22A10,10 0 0,0 22,12A10,10 0 0,0 12,2M12,20C7.59,20 4,16.41 4,12C4,7.59 7.59,4 12,4C16.41,4 20,7.59 20,12C20,16.41 16.41,20 12,20M12,6A4,4 0 0,0 8,10H10A2,2 0 0,1 12,8A2,2 0 0,1 14,10C14,12 11,11.75 11,15H13C13,12.75 16,12.5 16,10A4,4 0 0,0 12,6Z", At = "M12,3L2,12H5V20H19V12H22L12,3M10,8H14V18H12V10H10V8Z", Ct = "M12,2A7,7 0 0,0 5,9C5,11.38 6.19,13.47 8,14.74V17A1,1 0 0,0 9,18H15A1,1 0 0,0 16,17V14.74C17.81,13.47 19,11.38 19,9A7,7 0 0,0 12,2M9,21A1,1 0 0,0 10,22H14A1,1 0 0,0 15,21V20H9V21Z", Lt = "M11 15H6L13 1V9H18L11 23V15Z", St = "M12,17A2,2 0 0,0 14,15C14,13.89 13.1,13 12,13A2,2 0 0,0 10,15A2,2 0 0,0 12,17M18,8A2,2 0 0,1 20,10V20A2,2 0 0,1 18,22H6A2,2 0 0,1 4,20V10C4,8.89 4.9,8 6,8H7V6A5,5 0 0,1 12,1A5,5 0 0,1 17,6V8H18M12,3A3,3 0 0,0 9,6V8H15V6A3,3 0 0,0 12,3Z", Tt = "M18 1C15.24 1 13 3.24 13 6V8H4C2.9 8 2 8.89 2 10V20C2 21.11 2.9 22 4 22H16C17.11 22 18 21.11 18 20V10C18 8.9 17.11 8 16 8H15V6C15 4.34 16.34 3 18 3C19.66 3 21 4.34 21 6V8H23V6C23 3.24 20.76 1 18 1M10 13C11.1 13 12 13.89 12 15C12 16.11 11.11 17 10 17C8.9 17 8 16.11 8 15C8 13.9 8.9 13 10 13Z", Et = "M10,0.2C9,0.2 8.2,1 8.2,2C8.2,3 9,3.8 10,3.8C11,3.8 11.8,3 11.8,2C11.8,1 11,0.2 10,0.2M15.67,1A7.33,7.33 0 0,0 23,8.33V7A6,6 0 0,1 17,1H15.67M18.33,1C18.33,3.58 20.42,5.67 23,5.67V4.33C21.16,4.33 19.67,2.84 19.67,1H18.33M21,1A2,2 0 0,0 23,3V1H21M7.92,4.03C7.75,4.03 7.58,4.06 7.42,4.11L2,5.8V11H3.8V7.33L5.91,6.67L2,22H3.8L6.67,13.89L9,17V22H10.8V15.59L8.31,11.05L9.04,8.18L10.12,10H15V8.2H11.38L9.38,4.87C9.08,4.37 8.54,4.03 7.92,4.03Z", Rt = "M11,13H13V16H16V11H18L12,6L6,11H8V16H11V13M12,1L21,5V11C21,16.55 17.16,21.74 12,23C6.84,21.74 3,16.55 3,11V5L12,1Z", zt = "M21,14V15C21,16.91 19.93,18.57 18.35,19.41L19,22H17L16.5,20C16.33,20 16.17,20 16,20H8C7.83,20 7.67,20 7.5,20L7,22H5L5.65,19.41C4.07,18.57 3,16.91 3,15V14H2V12H20V5A1,1 0 0,0 19,4C18.5,4 18.12,4.34 18,4.79C18.63,5.33 19,6.13 19,7H13A3,3 0 0,1 16,4C16.06,4 16.11,4 16.17,4C16.58,2.84 17.69,2 19,2A3,3 0 0,1 22,5V14H21V14M19,14H5V15A3,3 0 0,0 8,18H16A3,3 0 0,0 19,15V14Z", Zt = "M11,9H9V2H7V9H5V2H3V9C3,11.12 4.66,12.84 6.75,12.97V22H9.25V12.97C11.34,12.84 13,11.12 13,9V2H11V9M16,6V14H18.5V22H21V2C18.24,2 16,4.24 16,6Z", jt = "M12.5 7C12.5 5.89 13.39 5 14.5 5H18C19.1 5 20 5.9 20 7V9.16C18.84 9.57 18 10.67 18 11.97V14H12.5V7M6 11.96V14H11.5V7C11.5 5.89 10.61 5 9.5 5H6C4.9 5 4 5.9 4 7V9.15C5.16 9.56 6 10.67 6 11.96M20.66 10.03C19.68 10.19 19 11.12 19 12.12V15H5V12C5 10.9 4.11 10 3 10S1 10.9 1 12V17C1 18.1 1.9 19 3 19V21H5V19H19V21H21V19C22.1 19 23 18.1 23 17V12C23 10.79 21.91 9.82 20.66 10.03Z", It = "M15,5V9H11V13H7V17H3V20H10V16H14V12H18V8H22V5H15Z", Dt = "M6,14H8L11,17H9L6,14M4,4H5V3A1,1 0 0,1 6,2H10A1,1 0 0,1 11,3V4H13V3A1,1 0 0,1 14,2H18A1,1 0 0,1 19,3V4H20A2,2 0 0,1 22,6V19A2,2 0 0,1 20,21V22H17V21H7V22H4V21A2,2 0 0,1 2,19V6A2,2 0 0,1 4,4M18,7A1,1 0 0,1 19,8A1,1 0 0,1 18,9A1,1 0 0,1 17,8A1,1 0 0,1 18,7M14,7A1,1 0 0,1 15,8A1,1 0 0,1 14,9A1,1 0 0,1 13,8A1,1 0 0,1 14,7M20,6H4V10H20V6M4,19H20V12H4V19M6,7A1,1 0 0,1 7,8A1,1 0 0,1 6,9A1,1 0 0,1 5,8A1,1 0 0,1 6,7M13,14H15L18,17H16L13,14Z", Pt = "M15 13V5A3 3 0 0 0 9 5V13A5 5 0 1 0 15 13M12 4A1 1 0 0 1 13 5V8H11V5A1 1 0 0 1 12 4Z", Bt = "M9,22H17V19.5C19.41,17.87 21,15.12 21,12V4A2,2 0 0,0 19,2H15C13.89,2 13,2.9 13,4V12H3C3,15.09 5,18 9,19.5V22M5.29,14H18.71C18.14,15.91 16.77,17.5 15,18.33V20H11V18.33C9,18 5.86,15.91 5.29,14M15,4H19V12H15V4M16,5V8H18V5H16Z", Ft = "M14.83,11.17C16.39,12.73 16.39,15.27 14.83,16.83C13.27,18.39 10.73,18.39 9.17,16.83L14.83,11.17M6,2H18A2,2 0 0,1 20,4V20A2,2 0 0,1 18,22H6A2,2 0 0,1 4,20V4A2,2 0 0,1 6,2M7,4A1,1 0 0,0 6,5A1,1 0 0,0 7,6A1,1 0 0,0 8,5A1,1 0 0,0 7,4M10,4A1,1 0 0,0 9,5A1,1 0 0,0 10,6A1,1 0 0,0 11,5A1,1 0 0,0 10,4M12,8A6,6 0 0,0 6,14A6,6 0 0,0 12,20A6,6 0 0,0 18,14A6,6 0 0,0 12,8Z", Ot = "M21 20V2H3V20H1V23H23V20M19 4V11H17V4M5 4H7V11H5M5 20V13H7V20M9 20V4H15V20M17 20V13H19V20Z";
const lt = {
  "mdi:bed": mt,
  "mdi:car": yt,
  "mdi:car-electric": $t,
  "mdi:coat-rack": vt,
  "mdi:desk": bt,
  "mdi:door": xt,
  "mdi:door-open": _t,
  "mdi:flower": wt,
  "mdi:garage": Ht,
  "mdi:garage-open": Vt,
  "mdi:hanger": kt,
  "mdi:help-circle-outline": Mt,
  "mdi:home-floor-1": At,
  "mdi:lightbulb": Ct,
  "mdi:lightning-bolt": Lt,
  "mdi:lock": St,
  "mdi:lock-open-variant": Tt,
  "mdi:motion-sensor": Et,
  "mdi:shield-home": Rt,
  "mdi:shower": zt,
  "mdi:silverware-fork-knife": Zt,
  "mdi:sofa": jt,
  "mdi:stairs": It,
  "mdi:stove": Dt,
  "mdi:thermometer": Pt,
  "mdi:toilet": Bt,
  "mdi:washing-machine": Ft,
  "mdi:window-open-variant": Ot
};
function ct(i) {
  if (!i) return;
  const n = i.trim();
  if (n in lt) return lt[n];
  if (/^[Mm]\s*-?\d/.test(n)) return n;
}
class qt {
  constructor(n, t = {}) {
    E(this, "holdMs");
    E(this, "moveThresholdPx");
    E(this, "callbacks");
    E(this, "timer", null);
    E(this, "activeRoom", null);
    E(this, "startX", 0);
    E(this, "startY", 0);
    E(this, "didHold", !1);
    this.callbacks = n, this.holdMs = t.holdMs ?? 500, this.moveThresholdPx = t.moveThresholdPx ?? 10;
  }
  pointerDown(n, t, o) {
    var a, c;
    this.cancel(), this.activeRoom = n, this.startX = t, this.startY = o, this.didHold = !1, (c = (a = this.callbacks).onPressChange) == null || c.call(a, n, !0), this.timer = setTimeout(() => {
      var l, h;
      if (this.timer = null, !this.activeRoom) return;
      const d = this.activeRoom;
      this.didHold = !0, (h = (l = this.callbacks).onPressChange) == null || h.call(l, d, !1), this.callbacks.onHold(d);
    }, this.holdMs);
  }
  pointerMove(n, t) {
    if (!this.activeRoom || !this.timer) return;
    Math.hypot(n - this.startX, t - this.startY) > this.moveThresholdPx && this.cancel();
  }
  pointerUp() {
    const n = this.activeRoom, t = this.didHold;
    this.cancel(), n && !t && this.callbacks.onTap(n);
  }
  cancel() {
    var n, t;
    this.timer !== null && (clearTimeout(this.timer), this.timer = null), this.activeRoom !== null && ((t = (n = this.callbacks).onPressChange) == null || t.call(n, this.activeRoom, !1), this.activeRoom = null), this.didHold = !1;
  }
}
function Gt(i = []) {
  return i.filter((n) => n.startsWith("light.") || n.startsWith("switch."));
}
const st = /* @__PURE__ */ new Set(["unknown", "unavailable", ""]);
function dt(i, n) {
  let t = 0, o = -1, a;
  for (const h of i) {
    const m = n[h];
    if (!m || m.state !== "on") continue;
    t++;
    const p = h.startsWith("switch.") ? 255 : typeof m.attributes.brightness == "number" ? m.attributes.brightness : 255;
    p > o && (o = p, a = m);
  }
  if (t === 0 || !a)
    return { on: !1, count: 0, level: 0, rgb: null };
  const c = a.attributes.rgb_color, d = a.attributes.color_mode, l = Array.isArray(c) && c.length === 3 && c.every((h) => typeof h == "number") && d !== "brightness" ? [c[0], c[1], c[2]] : null;
  return {
    on: !0,
    count: t,
    level: Math.max(0.12, Math.min(1, o / 255)),
    rgb: l
  };
}
function Nt(i, n) {
  const t = new Set(i.lights ?? []);
  for (const o of i.light_zones ?? [])
    for (const a of o.lights) t.add(a);
  return dt([...t], n);
}
function Wt(i, n) {
  var a;
  const t = i.occupancy ?? [];
  if (t.length === 0) return "none";
  let o = !1;
  for (const c of t) {
    const d = ((a = n[c]) == null ? void 0 : a.state) ?? "unknown";
    if (d === "on") return "occupied";
    d === "off" && (o = !0);
  }
  return o ? "clear" : "nodata";
}
function Yt(i, n) {
  if (!i.temperature) return { kind: "none" };
  const t = n[i.temperature];
  if (!t || st.has(t.state)) return { kind: "nodata" };
  const o = Number.parseFloat(t.state);
  if (Number.isNaN(o)) return { kind: "nodata" };
  const a = typeof t.attributes.unit_of_measurement == "string" ? t.attributes.unit_of_measurement : "°";
  return { kind: "ok", value: o, unit: a };
}
function Xt(i, n) {
  const t = n[i.entity];
  if (!t || st.has(t.state)) return "nodata";
  const o = t.state.toLowerCase();
  return o === "on" || o === "open" || o === "opening" ? "open" : "closed";
}
function Ut(i, n) {
  const t = n[i.present_entity], o = i.present_state ?? "home";
  if (!!!(t && t.state === o)) return { present: !1, charging: !1 };
  let c = !1;
  if (i.charging_entity) {
    const d = n[i.charging_entity];
    if (d && !st.has(d.state)) {
      const l = d.state.toLowerCase();
      c = l === "on" || l === "charging";
    }
  }
  return { present: !0, charging: c };
}
function Kt(i, n = [62, 77]) {
  const [t, o] = n, a = Math.max(1, o - t), c = Math.max(0, Math.min(1, (i - t) / a)), d = [
    [0, [70, 130, 255]],
    [0.33, [90, 190, 230]],
    [0.53, [110, 200, 120]],
    [0.73, [250, 190, 70]],
    [1, [240, 100, 60]]
  ];
  for (let l = 1; l < d.length; l++) {
    const [h, m] = d[l - 1], [p, j] = d[l];
    if (c <= p) {
      const f = (c - h) / (p - h);
      return [
        Math.round(m[0] + (j[0] - m[0]) * f),
        Math.round(m[1] + (j[1] - m[1]) * f),
        Math.round(m[2] + (j[2] - m[2]) * f)
      ];
    }
  }
  return d[d.length - 1][1];
}
function Jt(i) {
  const n = /* @__PURE__ */ new Set();
  for (const t of i.rooms) {
    for (const o of t.lights ?? []) n.add(o);
    for (const o of t.light_zones ?? [])
      for (const a of o.lights) n.add(a);
    for (const o of t.occupancy ?? []) n.add(o);
    t.temperature && n.add(t.temperature);
  }
  for (const t of i.openings ?? []) n.add(t.entity);
  for (const t of i.vehicles ?? [])
    n.add(t.present_entity), t.charging_entity && n.add(t.charging_entity);
  return [...n];
}
function r(i) {
  return i.toFixed(1);
}
function A(i) {
  return i.map((n) => `${r(n[0])},${r(n[1])}`).join(" ");
}
function G(i) {
  return i.replaceAll("&", "&amp;").replaceAll("<", "&lt;").replaceAll(">", "&gt;").replaceAll('"', "&quot;");
}
function X(i, n, t) {
  return [i[0] + (n[0] - i[0]) * t, i[1] + (n[1] - i[1]) * t];
}
function nt(i, n, t, o, a) {
  const c = ct(i);
  if (!c) return "";
  const d = o / 24;
  return `<path fill="${a}" transform="translate(${r(n - o / 2)},${r(t - o / 2)}) scale(${d.toFixed(4)})" d="${c}"/>`;
}
function W(i, n) {
  const t = i.replace("#", "");
  if (t.length !== 6) return i;
  const o = Math.min(255, Math.max(0, Math.round(parseInt(t.slice(0, 2), 16) * n))), a = Math.min(255, Math.max(0, Math.round(parseInt(t.slice(2, 4), 16) * n))), c = Math.min(255, Math.max(0, Math.round(parseInt(t.slice(4, 6), 16) * n)));
  return `rgb(${o},${a},${c})`;
}
function Qt(i, n, t, o, a) {
  const c = (i.level ?? 0) * o, d = t * 0.92, [l, h] = i.segment, m = i.style === "double", p = i.color ?? (a ? "#d8dde6" : "#f6f7f9"), j = a ? "#9aa3b2" : "#cfd5df", f = a ? "rgba(60,68,82,0.45)" : "rgba(120,130,148,0.45)", b = a ? "#3b4250" : "#5a4d3c", s = (g, $, k, M) => {
    const v = X(l, h, g), S = X(l, h, $);
    return [n(v[0], v[1], c + k), n(S[0], S[1], c + k), n(S[0], S[1], c + M), n(v[0], v[1], c + M)];
  }, u = s(0, 1, 0, d), w = (u[0][2] + u[1][2] + u[2][2] + u[3][2]) / 4 + 0.15, L = Math.hypot(u[1][0] - u[0][0], u[1][1] - u[0][1]), x = Math.hypot(u[3][0] - u[0][0], u[3][1] - u[0][1]), y = Math.abs((u[1][0] - u[0][0]) * (u[3][1] - u[0][1]) - (u[1][1] - u[0][1]) * (u[3][0] - u[0][0])) < Math.max(1, L * x) * 0.22;
  let H = `<polygon points="${A(u)}" fill="${p}" stroke="${j}" stroke-width="1.2" stroke-linejoin="round"/>`;
  H += `<line x1="${r(u[3][0])}" y1="${r(u[3][1])}" x2="${r(u[2][0])}" y2="${r(u[2][1])}" stroke="${p}" stroke-width="${y ? "4.6" : "2.4"}" stroke-linecap="butt"/>`, H += `<line x1="${r(u[3][0])}" y1="${r(u[3][1])}" x2="${r(u[2][0])}" y2="${r(u[2][1])}" stroke="${j}" stroke-width="1.2" stroke-linecap="round"/>`;
  const e = m ? [[0.03, 0.485], [0.515, 0.97]] : [[0.05, 0.95]];
  for (const [g, $] of e) {
    const k = s(g + ($ - g) * 0.18, $ - ($ - g) * 0.18, d * 0.56, d * 0.86), M = s(g + ($ - g) * 0.18, $ - ($ - g) * 0.18, d * 0.12, d * 0.44);
    H += `<polygon points="${A(k)}" fill="none" stroke="${f}" stroke-width="0.8"/>`, H += `<polygon points="${A(M)}" fill="none" stroke="${f}" stroke-width="0.8"/>`;
  }
  if (m) {
    const g = X(l, h, 0.5), $ = n(g[0], g[1], c), k = n(g[0], g[1], c + d);
    H += `<line x1="${r($[0])}" y1="${r($[1])}" x2="${r(k[0])}" y2="${r(k[1])}" stroke="${a ? "#4c5566" : "#8b94a5"}" stroke-width="${y ? "1.6" : "1"}"/>`;
    const M = X(l, h, 0.43), v = X(l, h, 0.57), S = n(M[0], M[1], c + (y ? d : d * 0.48)), R = n(v[0], v[1], c + (y ? d : d * 0.48));
    H += `<circle cx="${r(S[0])}" cy="${r(S[1])}" r="1.4" fill="${b}"/>`, H += `<circle cx="${r(R[0])}" cy="${r(R[1])}" r="1.4" fill="${b}"/>`;
  } else {
    const g = X(l, h, 0.82), $ = n(g[0], g[1], c + (y ? d : d * 0.48));
    H += `<circle cx="${r($[0])}" cy="${r($[1])}" r="1.3" fill="${b}"/>`;
  }
  return { depth: w, svg: `<g class="wall" aria-hidden="true">${H}</g>` };
}
function to(i, n, t, o, a) {
  const c = (i.level ?? 0) * o, d = c + t * (i.sill ?? 0.28), l = c + t * (i.top ?? 0.88), [h, m] = i.segment, p = [n(h[0], h[1], d), n(m[0], m[1], d), n(m[0], m[1], l), n(h[0], h[1], l)], j = (p[0][2] + p[1][2] + p[2][2] + p[3][2]) / 4 + 0.35, f = a ? "rgba(130,190,245,0.45)" : "rgba(145,205,250,0.62)", b = a ? "#74b9ff" : "#5aa9e6", s = a ? "#c7d1e0" : "#ffffff", u = Math.hypot(m[0] - h[0], m[1] - h[1]), w = i.panes ?? (u >= 48 ? 2 : 1), L = Math.hypot(p[1][0] - p[0][0], p[1][1] - p[0][1]), x = Math.hypot(p[3][0] - p[0][0], p[3][1] - p[0][1]), y = Math.abs((p[1][0] - p[0][0]) * (p[3][1] - p[0][1]) - (p[1][1] - p[0][1]) * (p[3][0] - p[0][0])) < Math.max(1, L * x) * 0.22;
  let H = `<polygon points="${A(p)}" fill="${f}" stroke="${s}" stroke-width="1.4" stroke-linejoin="round"/>`;
  if (y) {
    H += `<line x1="${r(p[3][0])}" y1="${r(p[3][1])}" x2="${r(p[2][0])}" y2="${r(p[2][1])}" stroke="${s}" stroke-width="5.2" stroke-linecap="butt"/>`, H += `<line x1="${r(p[3][0])}" y1="${r(p[3][1])}" x2="${r(p[2][0])}" y2="${r(p[2][1])}" stroke="${b}" stroke-width="2.8" stroke-linecap="butt"/>`;
    for (let e = 1; e < w; e++) {
      const g = X(h, m, e / w), $ = n(g[0], g[1], l);
      H += `<circle cx="${r($[0])}" cy="${r($[1])}" r="1.4" fill="${s}"/>`;
    }
  } else {
    H += `<line x1="${r(p[0][0])}" y1="${r(p[0][1])}" x2="${r(p[1][0])}" y2="${r(p[1][1])}" stroke="${s}" stroke-width="2" stroke-linecap="round"/>`;
    for (let e = 1; e < w; e++) {
      const g = X(h, m, e / w), $ = n(g[0], g[1], d), k = n(g[0], g[1], l);
      H += `<line x1="${r($[0])}" y1="${r($[1])}" x2="${r(k[0])}" y2="${r(k[1])}" stroke="${s}" stroke-width="1.1"/>`;
    }
  }
  return { depth: j, svg: `<g class="wall" aria-hidden="true">${H}</g>` };
}
function oo(i, n, t, o, a, c) {
  const d = (i.level ?? -1) * o, l = i.width ?? 68, h = i.length ?? 160, [m, p] = i.at, j = i.facing === "south" ? -1 : 1, f = i.color ?? (a ? "#6d7788" : "#8d95a3"), b = (i.body_style ?? "suv") === "suv", s = (O, Q, tt = 2) => t(m + O * (l / 2), p - Q * j * (h / 2), d + tt), u = `car-${c}-${G(i.id)}`, w = `<linearGradient id="${u}" x1="0%" y1="0%" x2="100%" y2="100%"><stop offset="0%" stop-color="${W(f, 1.16)}"/><stop offset="50%" stop-color="${f}"/><stop offset="100%" stop-color="${W(f, 0.78)}"/></linearGradient>`, L = [
    s(-1.06, 0.94, 0.5),
    s(1.06, 0.94, 0.5),
    s(1.06, -0.96, 0.5),
    s(-1.06, -0.96, 0.5)
  ], x = [
    s(-0.74, 1, 2),
    s(0.74, 1, 2),
    s(0.96, 0.86, 2),
    s(1, 0.52, 2),
    s(1, -0.78, 2),
    s(0.92, -0.96, 2),
    s(0.76, -1, 2),
    s(-0.76, -1, 2),
    s(-0.92, -0.96, 2),
    s(-1, -0.78, 2),
    s(-1, 0.52, 2),
    s(-0.96, 0.86, 2)
  ], y = 8, H = b ? [s(-0.68, 0.24, y), s(0.68, 0.24, y), s(0.68, -0.74, y), s(-0.68, -0.74, y)] : [s(-0.66, 0.16, y), s(0.66, 0.16, y), s(0.64, -0.52, y), s(-0.64, -0.52, y)], e = [
    s(-0.78, 0.5, 4),
    s(0.78, 0.5, 4),
    s(0.68, 0.24, y),
    s(-0.68, 0.24, y)
  ], g = b ? [s(-0.68, -0.74, y), s(0.68, -0.74, y), s(0.78, -0.9, 4.5), s(-0.78, -0.9, 4.5)] : [s(-0.64, -0.52, y), s(0.64, -0.52, y), s(0.76, -0.82, 4), s(-0.76, -0.82, 4)], $ = [s(-0.88, 0.42, 4), s(-0.68, 0.22, y), s(-0.68, -0.72, y), s(-0.88, -0.82, 4.5)], k = [s(0.88, 0.42, 4), s(0.68, 0.22, y), s(0.68, -0.72, y), s(0.88, -0.82, 4.5)], M = [s(-1, 0.4, 4), s(-1.18, 0.34, 4), s(-1.16, 0.26, 4), s(-1, 0.3, 4)], v = [s(1, 0.4, 4), s(1.18, 0.34, 4), s(1.16, 0.26, 4), s(1, 0.3, 4)], S = [s(-0.82, 0.96, 3), s(-0.46, 0.99, 3), s(-0.5, 0.91, 3), s(-0.86, 0.87, 3)], R = [s(0.82, 0.96, 3), s(0.46, 0.99, 3), s(0.5, 0.91, 3), s(0.86, 0.87, 3)], T = [s(-0.84, -0.96, 3), s(-0.48, -0.99, 3), s(-0.5, -0.92, 3), s(-0.88, -0.89, 3)], V = [s(0.84, -0.96, 3), s(0.48, -0.99, 3), s(0.5, -0.92, 3), s(0.88, -0.89, 3)], Z = s(-0.46, 0.88, 3.2), _ = s(-0.54, 0.52, 4.2), B = s(0.46, 0.88, 3.2), U = s(0.54, 0.52, 4.2), K = s(-0.58, 0.16, y + 0.5), z = s(-0.58, -0.68, y + 0.5), I = s(0.58, 0.16, y + 0.5), D = s(0.58, -0.68, y + 0.5), P = a ? "#1c2330" : "#2c384a", F = W(f, 0.58), q = s(0, -0.22, y + 0.5), N = s(0, -0.44, y + 0.5);
  let C = '<g class="labels" aria-hidden="true">';
  return C += `<polygon points="${A(L)}" fill="rgba(0,0,0,${a ? "0.42" : "0.22"})"/>`, C += `<polygon points="${A(M)}" fill="${W(f, 0.88)}" stroke="${F}" stroke-width="0.7"/>`, C += `<polygon points="${A(v)}" fill="${W(f, 0.88)}" stroke="${F}" stroke-width="0.7"/>`, C += `<polygon points="${A(x)}" fill="url(#${u})" stroke="${F}" stroke-width="1.1" stroke-linejoin="round"/>`, C += `<line x1="${r(Z[0])}" y1="${r(Z[1])}" x2="${r(_[0])}" y2="${r(_[1])}" stroke="${W(f, 0.72)}" stroke-width="0.8" opacity="0.65"/>`, C += `<line x1="${r(B[0])}" y1="${r(B[1])}" x2="${r(U[0])}" y2="${r(U[1])}" stroke="${W(f, 0.72)}" stroke-width="0.8" opacity="0.65"/>`, C += `<polygon points="${A(S)}" fill="#fff8dc" opacity="0.9"/>`, C += `<polygon points="${A(R)}" fill="#fff8dc" opacity="0.9"/>`, C += `<polygon points="${A(T)}" fill="#d93829" opacity="0.88"/>`, C += `<polygon points="${A(V)}" fill="#d93829" opacity="0.88"/>`, C += `<polygon points="${A(e)}" fill="${P}" opacity="0.92"/>`, C += `<polygon points="${A(g)}" fill="${P}" opacity="0.9"/>`, C += `<polygon points="${A($)}" fill="${P}" opacity="0.78"/>`, C += `<polygon points="${A(k)}" fill="${P}" opacity="0.78"/>`, C += `<polygon points="${A(H)}" fill="${W(f, 1.08)}" stroke="${W(f, 0.75)}" stroke-width="0.8"/>`, b && (C += `<line x1="${r(K[0])}" y1="${r(K[1])}" x2="${r(z[0])}" y2="${r(z[1])}" stroke="#333a45" stroke-width="1.3" stroke-linecap="round" opacity="0.8"/>`, C += `<line x1="${r(I[0])}" y1="${r(I[1])}" x2="${r(D[0])}" y2="${r(D[1])}" stroke="#333a45" stroke-width="1.3" stroke-linecap="round" opacity="0.8"/>`), C += `<text class="lbl sm" x="${r(q[0])}" y="${r(q[1])}" text-anchor="middle" style="fill:${a ? "#1c2230" : "#222834"};stroke:rgba(255,255,255,0.65);stroke-width:2px">${G(i.name)}</text>`, n && (C += nt("mdi:lightning-bolt", N[0], N[1], 15, "#f59f00")), C += "</g>", { defs: w, svg: C };
}
function eo(i) {
  const { config: n, states: t, layer: o, projector: a, walls: c, darkMode: d, uid: l } = i, h = { ...Y, ...n.view }, m = h.wall_height, p = h.lower_offset, j = n.temp_range ?? [62, 77], f = a.screen;
  let b = `<pattern id="hatch-${l}" width="6" height="6" patternUnits="userSpaceOnUse" patternTransform="rotate(45)"><rect width="6" height="6" fill="transparent"/><line x1="0" y1="0" x2="0" y2="6" stroke="var(--fp-nodata)" stroke-width="1.6" opacity="0.55"/></pattern>`, s = "", u = "", w = "";
  const L = [...n.rooms].sort((e, g) => (e.level ?? 0) - (g.level ?? 0));
  for (const e of L) {
    const g = (e.level ?? 0) * p, $ = e.polygon.map((z) => f(z[0], z[1], g)), k = e.outdoor ? "var(--fp-floor-out)" : e.utility ? "var(--fp-floor-util)" : e.level ? "var(--fp-floor-lower)" : "var(--fp-floor)", M = Nt(e, t), v = Wt(e, t), S = Yt(e, t), R = ht(e.polygon), T = f(R[0], R[1], g);
    let V = "";
    if (e.stairs && e.polygon.length === 4) {
      const z = e.polygon.map((O) => O[1]), I = e.polygon.map((O) => O[0]), D = Math.min(...z), P = Math.max(...z), F = Math.min(...I), q = Math.max(...I), N = [
        f(F, D, g),
        f(q, D, g),
        f(q, P, g - p),
        f(F, P, g - p)
      ];
      V += `<polygon class="floor" points="${A(N)}" fill="${k}" stroke="none"/>`;
      const C = 9;
      for (let O = 0; O <= C; O++) {
        const Q = D + (P - D) * O / C, tt = g - p * O / C, it = f(F, Q, tt), rt = f(q, Q, tt);
        V += `<line x1="${r(it[0])}" y1="${r(it[1])}" x2="${r(rt[0])}" y2="${r(rt[1])}" stroke="var(--fp-wall-dark)" stroke-width="1.2"/>`;
      }
    } else
      V += `<polygon class="floor" points="${A($)}" fill="${k}" stroke="none"/>`;
    if (o === "lights") {
      if (e.light_zones && e.light_zones.length > 0) {
        const z = `clip-${l}-${G(e.id)}`;
        let I = "";
        for (const D of e.light_zones) {
          const P = dt(D.lights, t);
          if (!P.on) continue;
          const F = P.rgb ? P.rgb.join(",") : "255,196,100", q = f(D.at[0], D.at[1], g), N = (D.radius ?? 150) * a.scale, C = N * Math.cos(a.tiltRad), O = `gz-${l}-${G(e.id)}-${G(D.id)}`;
          b += `<radialGradient id="${O}" cx="50%" cy="50%" r="50%"><stop offset="0" stop-color="rgb(${F})" stop-opacity="${(0.36 + 0.56 * P.level).toFixed(2)}"/><stop offset="0.65" stop-color="rgb(${F})" stop-opacity="${(0.14 + 0.24 * P.level).toFixed(2)}"/><stop offset="1" stop-color="rgb(${F})" stop-opacity="0"/></radialGradient>`, I += `<ellipse cx="${r(q[0])}" cy="${r(q[1])}" rx="${r(N)}" ry="${r(C)}" fill="url(#${O})"/>`;
        }
        I && (b += `<clipPath id="${z}"><polygon points="${A($)}"/></clipPath>`, V += `<g clip-path="url(#${z})">${I}</g>`);
      } else if (M.on) {
        const z = M.rgb ? M.rgb.join(",") : "255,196,100", I = `g-${l}-${G(e.id)}`;
        b += `<radialGradient id="${I}" cx="50%" cy="50%" r="70%"><stop offset="0" stop-color="rgb(${z})" stop-opacity="${(0.35 + 0.6 * M.level).toFixed(2)}"/><stop offset="1" stop-color="rgb(${z})" stop-opacity="${(0.12 + 0.28 * M.level).toFixed(2)}"/></radialGradient>`, V += `<polygon points="${A($)}" fill="url(#${I})"/>`;
      }
    }
    if (o === "temp")
      if (S.kind === "ok") {
        const z = Kt(S.value, j).join(",");
        V += `<polygon points="${A($)}" fill="rgb(${z})" fill-opacity="${d ? "0.45" : "0.38"}"/>`;
      } else S.kind === "nodata" && (V += `<polygon points="${A($)}" fill="url(#hatch-${l})"/>`);
    if (o === "security" && (V += `<polygon points="${A($)}" fill="var(--fp-card)" fill-opacity="0.35"/>`), o !== "temp")
      if (v === "occupied") {
        const z = e.polygon.map((N) => N[0]), I = Math.max(...z) - Math.min(...z), D = Math.min(26, Math.max(10, I * a.scale * 0.32)), P = D * Math.cos(a.tiltRad) + 3, F = `o-${l}-${G(e.id)}`;
        b += `<radialGradient id="${F}"><stop offset="0" stop-color="var(--fp-accent)" stop-opacity="0.55"/><stop offset="1" stop-color="var(--fp-accent)" stop-opacity="0"/></radialGradient>`;
        const q = e.small ? T[1] : T[1] + 12;
        V += `<ellipse class="pulse" cx="${r(T[0])}" cy="${r(q)}" rx="${r(D)}" ry="${r(P)}" fill="url(#${F})"/>`;
      } else v === "nodata" && (V += `<polygon points="${A($)}" fill="url(#hatch-${l})"/>`);
    const Z = !e.utility, _ = e.label_at ? f(e.label_at[0], e.label_at[1], g) : T, B = [e.name];
    (e.lights ?? []).length > 0 && B.push(M.on ? `lights on ${Math.round(M.level * 100)}%` : "lights off"), v === "occupied" ? B.push("occupied") : v === "clear" ? B.push("empty") : v === "nodata" && B.push("occupancy no data"), S.kind === "ok" ? B.push(`${Math.round(S.value)} degrees`) : S.kind === "nodata" && B.push("temperature no data");
    const U = Z && e.small ? `<circle class="hit" cx="${r(_[0])}" cy="${r(_[1])}" r="23"/>` : "", K = Z ? `<g class="room" tabindex="0" role="button" aria-label="${G(B.join(", "))}" data-room="${G(e.id)}">${V}${U}</g>` : `<g aria-hidden="true">${V}</g>`;
    if ((e.level ?? 0) < 0 ? s += K : u += K, !e.no_label && !e.utility) {
      const z = o === "lights" && M.on;
      if (e.small || e.stairs)
        if (e.icon) {
          const I = _[1] - (o === "temp" && S.kind !== "none" ? 6 : 0);
          w += nt(e.icon, _[0], I, 18, z ? "#d98c00" : "var(--fp-muted)");
        } else e.label && (w += `<text class="lbl sm" x="${r(_[0])}" y="${r(_[1] + 4)}" text-anchor="middle">${G(e.label)}</text>`);
      else
        w += `<text class="lbl" x="${r(_[0])}" y="${r(_[1] - 2)}" text-anchor="middle">${G(e.label ?? e.name)}</text>`;
      if (o === "temp" && S.kind !== "none") {
        const I = S.kind === "ok" ? `${Math.round(S.value)}°` : "no data";
        w += `<text class="lbl temp" x="${r(_[0])}" y="${r(_[1] + (e.small ? 16 : 12))}" text-anchor="middle">${I}</text>`;
      } else o === "lights" && !e.small && M.on && M.count > 0 && (w += `<text class="lbl temp" x="${r(_[0])}" y="${r(_[1] + 11)}" text-anchor="middle">${Math.round(M.level * 100)}%</text>`);
      v === "nodata" && o !== "temp" && (w += nt(
        "mdi:help-circle-outline",
        _[0] + (e.small ? 13 : 30),
        _[1] - (e.small ? 10 : 6),
        13,
        "var(--fp-nodata)"
      ));
    }
  }
  let x = "";
  for (const e of n.vehicles ?? []) {
    const g = Ut(e, t);
    if (!g.present) continue;
    const $ = oo(e, g.charging, f, p, d, l);
    b += $.defs, x += $.svg;
  }
  const y = [], H = [-0.6, -0.8];
  for (const e of c) {
    if (e.kind === "open")
      continue;
    const g = e.kind === "low" ? m * 0.4 : e.kind === "rail" ? m * 0.35 : m, $ = e.zhiBase + g, k = [
      f(e.a[0], e.a[1], e.zlo),
      f(e.b[0], e.b[1], e.zlo),
      f(e.b[0], e.b[1], $),
      f(e.a[0], e.a[1], $)
    ], M = e.b[0] - e.a[0], v = e.b[1] - e.a[1], S = Math.hypot(M, v) || 1, T = Math.abs((-v * H[0] + M * H[1]) / S) > 0.6 ? "var(--fp-wall)" : "var(--fp-wall-dark)", V = (k[0][2] + k[1][2] + k[2][2] + k[3][2]) / 4;
    y.push({
      depth: V,
      svg: `<g class="wall"><polygon points="${A(k)}" fill="${T}" fill-opacity="${e.kind === "rail" ? "0.55" : "0.85"}"/><line x1="${r(k[3][0])}" y1="${r(k[3][1])}" x2="${r(k[2][0])}" y2="${r(k[2][1])}" stroke="var(--fp-cap)" stroke-width="${e.kind === "rail" ? "1.2" : "2"}" stroke-linecap="round"/></g>`
    });
  }
  for (const e of n.doors ?? [])
    y.push(Qt(e, f, m, p, d));
  for (const e of n.windows ?? [])
    y.push(to(e, f, m, p, d));
  for (const e of n.openings ?? []) {
    const g = (e.level ?? 0) * p, $ = Xt(e, t), k = e.kind === "window" ? g + m * 0.28 : g, M = e.kind === "window" ? g + m * 0.88 : g + m * (e.kind === "garage" ? 0.8 : 0.9), v = [
      f(e.segment[0][0], e.segment[0][1], k),
      f(e.segment[1][0], e.segment[1][1], k),
      f(e.segment[1][0], e.segment[1][1], M),
      f(e.segment[0][0], e.segment[0][1], M)
    ], S = (v[0][2] + v[2][2]) / 2 + 0.5, R = o === "security" || $ === "open", T = $ === "open" ? "var(--fp-warn)" : $ === "nodata" ? "var(--fp-nodata)" : "var(--fp-ok)";
    let V = "";
    if (e.kind === "window" && !R && $ === "closed") {
      const Z = d ? "rgba(130,190,245,0.42)" : "rgba(145,205,250,0.58)", _ = d ? "#c7d1e0" : "#ffffff";
      V += `<polygon points="${A(v)}" fill="${Z}" stroke="${_}" stroke-width="1.4" stroke-linejoin="round"/>`, V += `<line x1="${r(v[0][0])}" y1="${r(v[0][1])}" x2="${r(v[1][0])}" y2="${r(v[1][1])}" stroke="${_}" stroke-width="2" stroke-linecap="round"/>`;
    } else if ($ === "open" && e.kind !== "window")
      V += `<polygon points="${A(v)}" fill="${T}" fill-opacity="0.18" stroke="${T}" stroke-width="2"/>`;
    else {
      const Z = $ === "open" ? "0.9" : R ? "0.7" : "0.35";
      V += `<polygon points="${A(v)}" fill="${T}" fill-opacity="${Z}"/>`;
    }
    if (R) {
      const Z = (v[2][0] + v[3][0]) / 2, _ = (v[2][1] + v[3][1]) / 2 - 8, B = $ === "open" ? "Open" : $ === "nodata" ? "?" : "✓";
      V += `<text class="lbl sm" x="${r(Z)}" y="${r(_)}" text-anchor="middle" style="fill:${T}">${B}</text>`;
    }
    y.push({ depth: S, svg: `<g class="wall" aria-hidden="true">${V}</g>` });
  }
  return y.sort((e, g) => e.depth - g.depth), `<svg class="plan" viewBox="0 0 ${r(a.width)} ${r(a.height)}" role="group" aria-label="Floor plan, ${o} layer"><defs>${b}</defs>` + s + x + u + y.map((e) => e.svg).join("") + `<g class="labels">${w}</g></svg>`;
}
let no = 0;
function et(i) {
  return `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="${ct(i) ?? ""}"/></svg>`;
}
const so = {
  lights: '<span><i style="background:rgb(255,196,100)"></i>Light on</span><span><i style="background:var(--fp-accent);opacity:0.65"></i>Occupied</span><span><i style="background:repeating-linear-gradient(45deg,var(--fp-nodata) 0 2px,transparent 2px 5px)"></i>No data</span>',
  temp: '<span><i style="background:rgb(70,130,255)"></i>Cool</span><span><i style="background:rgb(110,200,120)"></i>Mid</span><span><i style="background:rgb(240,100,60)"></i>Warm</span><span><i style="background:repeating-linear-gradient(45deg,var(--fp-nodata) 0 2px,transparent 2px 5px)"></i>No data</span>',
  security: '<span><i style="background:var(--fp-ok)"></i>Closed</span><span><i style="background:var(--fp-warn)"></i>Open</span><span><i style="background:var(--fp-nodata)"></i>No data</span>'
};
class io extends HTMLElement {
  constructor() {
    super();
    E(this, "_root");
    E(this, "_config");
    E(this, "_hass");
    E(this, "_walls", []);
    E(this, "_projector");
    E(this, "_entities", []);
    E(this, "_lastSig", "");
    E(this, "_layer", "lights");
    E(this, "_uid");
    E(this, "_tapHold");
    E(this, "_shellBuilt", !1);
    E(this, "_toastTimer", null);
    this._uid = `fp${++no}`, this._root = this.attachShadow({ mode: "open" }), this._tapHold = new qt({
      onTap: (t) => this._handleTap(t),
      onHold: (t) => this._handleHold(t),
      onPressChange: (t, o) => {
        const a = this._root.querySelector(`[data-room="${CSS.escape(t)}"]`);
        a == null || a.classList.toggle("pressing", o);
      }
    });
  }
  static getConfigElement() {
    return document.createElement("floorplan-3d-card-editor");
  }
  static getStubConfig() {
    return {
      type: "custom:floorplan-3d-card",
      view: { ...Y },
      default_layer: "lights",
      show_legend: !0,
      rooms: [
        {
          id: "living",
          name: "Living Room",
          icon: "mdi:sofa",
          polygon: [
            [0, 140],
            [240, 140],
            [240, 280],
            [0, 280]
          ],
          lights: []
        },
        {
          id: "kitchen",
          name: "Kitchen",
          icon: "mdi:stove",
          polygon: [
            [0, 0],
            [140, 0],
            [140, 140],
            [0, 140]
          ],
          lights: []
        },
        {
          id: "bedroom",
          name: "Bedroom",
          icon: "mdi:bed",
          polygon: [
            [140, 0],
            [280, 0],
            [280, 140],
            [140, 140]
          ],
          lights: []
        }
      ],
      edges: [{ rooms: ["kitchen", "living"], kind: "open" }]
    };
  }
  setConfig(t) {
    if (!t || !Array.isArray(t.rooms) || t.rooms.length === 0)
      throw new Error("floorplan-3d-card: 'rooms' must be a non-empty array");
    this._config = t;
    const o = { ...Y, ...t.view };
    this._walls = ut(
      t.rooms,
      o.lower_offset,
      t.edges ?? [],
      t.segment_overrides ?? [],
      t.doorways ?? [],
      t.openings ?? [],
      t.doors ?? []
    ), this._projector = gt(t.rooms, o), this._entities = Jt(t), this._layer = t.default_layer ?? "lights", this._lastSig = "", this._shellBuilt = !1, this._render();
  }
  set hass(t) {
    if (this._hass = t, !this._config) return;
    const o = this._computeStateSignature(t);
    o !== this._lastSig && (this._lastSig = o, this._renderPlan());
  }
  getCardSize() {
    return 6;
  }
  getGridOptions() {
    return { columns: 12, min_columns: 6 };
  }
  disconnectedCallback() {
    this._tapHold.cancel(), this._toastTimer !== null && (clearTimeout(this._toastTimer), this._toastTimer = null);
  }
  _isDark() {
    var t, o;
    return (t = this._hass) != null && t.themes && typeof this._hass.themes.darkMode == "boolean" ? this._hass.themes.darkMode : ((o = window.matchMedia) == null ? void 0 : o.call(window, "(prefers-color-scheme: dark)").matches) ?? !1;
  }
  _computeStateSignature(t) {
    const o = [this._isDark() ? "d" : "l", this._layer];
    for (const a of this._entities) {
      const c = t.states[a];
      if (!c)
        o.push(`${a}:-`);
      else {
        const d = c.attributes.brightness ?? "", l = Array.isArray(c.attributes.rgb_color) ? c.attributes.rgb_color.join(",") : "";
        o.push(`${a}:${c.state}:${d}:${l}`);
      }
    }
    return o.join("|");
  }
  _render() {
    this._config && (this._shellBuilt || (this._buildShell(), this._shellBuilt = !0), this._renderPlan());
  }
  _buildShell() {
    var c, d;
    const t = (c = this._config) == null ? void 0 : c.title, o = ((d = this._config) == null ? void 0 : d.show_legend) !== !1;
    this._root.innerHTML = `
      <style>
        :host {
          display: block;
          --fp-card: var(--ha-card-background, var(--card-background-color, #ffffff));
          --fp-bg: var(--secondary-background-color, #eef0f4);
          --fp-text: var(--primary-text-color, #1c2230);
          --fp-muted: var(--secondary-text-color, #677084);
          --fp-line: var(--divider-color, #d9dde5);
          --fp-floor: #f4f1ea;
          --fp-floor-out: #e6ece2;
          --fp-floor-util: #e7e4dd;
          --fp-floor-lower: #e9e6df;
          --fp-wall: #c9ced8;
          --fp-wall-dark: #a9b0bd;
          --fp-cap: #6b7385;
          --fp-accent: var(--primary-color, #3b6fe0);
          --fp-warn: var(--warning-color, #e8590c);
          --fp-ok: var(--success-color, #2f9e44);
          --fp-nodata: #9aa1ae;
        }
        :host([data-dark]) {
          --fp-floor: #262c36;
          --fp-floor-out: #22302a;
          --fp-floor-util: #20252d;
          --fp-floor-lower: #1f242c;
          --fp-wall: #3b4350;
          --fp-wall-dark: #2d343f;
          --fp-cap: #8a94a8;
          --fp-nodata: #6c7483;
        }
        ha-card {
          padding: 10px 8px 10px;
          position: relative;
          overflow: hidden;
        }
        .title {
          font-size: 16px;
          font-weight: 600;
          color: var(--fp-text);
          margin: 2px 6px 8px;
        }
        .seg {
          display: flex;
          background: var(--fp-bg);
          border-radius: 12px;
          padding: 3px;
          margin: 0 4px 4px;
        }
        .seg button {
          flex: 1;
          border: 0;
          background: transparent;
          padding: 8px 4px;
          border-radius: 9px;
          min-height: 40px;
          display: flex;
          gap: 6px;
          align-items: center;
          justify-content: center;
          cursor: pointer;
          color: var(--fp-muted);
          font: 550 13px/1.2 inherit;
          font-family: inherit;
        }
        .seg button svg {
          width: 18px;
          height: 18px;
          fill: currentColor;
        }
        .seg button[aria-pressed="true"] {
          background: var(--fp-card);
          color: var(--fp-text);
          box-shadow: 0 1px 3px rgba(0, 0, 0, 0.14);
        }
        svg.plan {
          display: block;
          width: 100%;
          height: auto;
          touch-action: manipulation;
          -webkit-tap-highlight-color: transparent;
          user-select: none;
          -webkit-user-select: none;
        }
        .room { cursor: pointer; outline: none; }
        .room .hit { fill: transparent; }
        .room:focus-visible .floor { stroke: var(--fp-accent); stroke-width: 3; }
        .room.pressing .floor { opacity: 0.78; }
        .wall, .labels { pointer-events: none; }
        .lbl {
          font: 650 11.5px/1 system-ui, -apple-system, "Segoe UI", Roboto, sans-serif;
          fill: var(--fp-text);
          paint-order: stroke;
          stroke: var(--fp-card);
          stroke-width: 3px;
          stroke-opacity: 0.65;
        }
        .lbl.sm { font-size: 10px; font-weight: 600; fill: var(--fp-muted); }
        .lbl.temp { font-size: 10.5px; font-weight: 600; fill: var(--fp-muted); }
        .pulse { animation: fp-pulse 2.6s ease-in-out infinite; }
        @keyframes fp-pulse { 0%, 100% { opacity: 0.25; } 50% { opacity: 0.75; } }
        @media (prefers-reduced-motion: reduce) {
          .pulse { animation: none; opacity: 0.55; }
        }
        .legend {
          display: flex;
          flex-wrap: wrap;
          gap: 4px 12px;
          font-size: 11.5px;
          color: var(--fp-muted);
          padding: 4px 8px 0;
        }
        .legend i {
          display: inline-block;
          width: 10px;
          height: 10px;
          border-radius: 3px;
          margin-right: 4px;
          vertical-align: -1px;
        }
        .toast {
          position: absolute;
          left: 50%;
          bottom: 16px;
          transform: translateX(-50%);
          background: rgba(24, 28, 36, 0.88);
          color: #fff;
          padding: 7px 14px;
          border-radius: 12px;
          font-size: 13px;
          opacity: 0;
          pointer-events: none;
          transition: opacity 0.2s;
          white-space: nowrap;
        }
        .toast.show { opacity: 1; }
      </style>
      <ha-card>
        ${t ? `<div class="title">${t}</div>` : ""}
        <div class="seg" role="group" aria-label="Floor plan layer">
          <button type="button" data-layer="lights" aria-pressed="true">${et("mdi:lightbulb")}Lights</button>
          <button type="button" data-layer="temp" aria-pressed="false">${et("mdi:thermometer")}Temp</button>
          <button type="button" data-layer="security" aria-pressed="false">${et("mdi:shield-home")}Security</button>
        </div>
        <div class="plan-host"></div>
        ${o ? '<div class="legend"></div>' : ""}
        <div class="toast" role="status" aria-live="polite"></div>
      </ha-card>
    `, this._root.querySelectorAll(".seg button").forEach((l) => {
      l.addEventListener("click", () => {
        const h = l.dataset.layer;
        !h || h === this._layer || (this._layer = h, this._lastSig = "", this._renderPlan());
      });
    });
    const a = this._root.querySelector(".plan-host");
    a && (a.addEventListener("pointerdown", (l) => {
      var m;
      if (l.button !== 0 && l.pointerType === "mouse") return;
      const h = (m = l.target) == null ? void 0 : m.closest(".room");
      h != null && h.dataset.room && this._tapHold.pointerDown(h.dataset.room, l.clientX, l.clientY);
    }), a.addEventListener("pointermove", (l) => {
      this._tapHold.pointerMove(l.clientX, l.clientY);
    }), a.addEventListener("pointerup", () => {
      this._tapHold.pointerUp();
    }), a.addEventListener("pointercancel", () => {
      this._tapHold.cancel();
    }), a.addEventListener("contextmenu", (l) => {
      var h;
      (h = l.target) != null && h.closest(".room") && l.preventDefault();
    }), a.addEventListener("keydown", (l) => {
      var m;
      const h = (m = l.target) == null ? void 0 : m.closest(".room");
      h != null && h.dataset.room && (l.key === "Enter" || l.key === " " ? (l.preventDefault(), this._handleTap(h.dataset.room)) : (l.key === "l" || l.key === "L") && (l.preventDefault(), this._handleHold(h.dataset.room)));
    }));
  }
  _renderPlan() {
    var c;
    if (!this._config || !this._projector) return;
    const t = this._isDark();
    this.toggleAttribute("data-dark", t), this._root.querySelectorAll(".seg button").forEach((d) => {
      d.setAttribute("aria-pressed", String(d.dataset.layer === this._layer));
    });
    const o = this._root.querySelector(".plan-host");
    o && (o.innerHTML = eo({
      config: this._config,
      states: ((c = this._hass) == null ? void 0 : c.states) ?? {},
      layer: this._layer,
      projector: this._projector,
      walls: this._walls,
      darkMode: t,
      uid: this._uid
    }));
    const a = this._root.querySelector(".legend");
    a && (a.innerHTML = so[this._layer]);
  }
  _findRoom(t) {
    var o;
    return (o = this._config) == null ? void 0 : o.rooms.find((a) => a.id === t);
  }
  _handleTap(t) {
    const o = this._findRoom(t);
    if (o) {
      if (o.tap_action) {
        this._executeAction(o.tap_action, o);
        return;
      }
      this._navigate(`#${o.id}`);
    }
  }
  _handleHold(t) {
    const o = this._findRoom(t);
    if (o) {
      if (o.hold_action) {
        this._executeAction(o.hold_action, o);
        return;
      }
      this._toggleRoomLights(o);
    }
  }
  _toggleRoomLights(t) {
    if (!this._hass) return;
    const o = [...t.lights ?? [], ...(t.light_zones ?? []).flatMap((l) => l.lights)], a = Gt([...new Set(o)]);
    if (a.length === 0) {
      this._showToast(`${t.name}: no lights`);
      return;
    }
    const c = a.some((l) => {
      var h, m;
      return ((m = (h = this._hass) == null ? void 0 : h.states[l]) == null ? void 0 : m.state) === "on";
    }), d = c ? "turn_off" : "turn_on";
    this._hass.callService("homeassistant", d, { entity_id: a }), typeof navigator < "u" && typeof navigator.vibrate == "function" && navigator.vibrate(30), this._showToast(`${t.name} lights ${c ? "off" : "on"}`);
  }
  _executeAction(t, o) {
    var a;
    switch (t.action) {
      case "none":
        return;
      case "navigate":
        t.navigation_path && this._navigate(t.navigation_path);
        return;
      case "more-info": {
        const c = t.entity ?? ((a = o.lights) == null ? void 0 : a[0]) ?? o.temperature;
        if (!c) return;
        this.dispatchEvent(
          new CustomEvent("hass-more-info", {
            detail: { entityId: c },
            bubbles: !0,
            composed: !0
          })
        );
        return;
      }
      case "toggle":
        this._toggleRoomLights(o);
        return;
      case "call-service":
      case "perform-action": {
        if (!this._hass) return;
        const c = t.perform_action ?? t.service;
        if (!c || !c.includes(".")) return;
        const [d, l] = c.split(".", 2);
        this._hass.callService(
          d,
          l,
          t.data ?? t.service_data,
          t.target
        );
        return;
      }
    }
  }
  _navigate(t) {
    window.history.pushState(null, "", t), window.dispatchEvent(new Event("location-changed"));
  }
  _showToast(t) {
    const o = this._root.querySelector(".toast");
    o && (o.textContent = t, o.classList.add("show"), this._toastTimer !== null && clearTimeout(this._toastTimer), this._toastTimer = setTimeout(() => {
      o.classList.remove("show"), this._toastTimer = null;
    }, 1400));
  }
}
class ro extends HTMLElement {
  constructor() {
    super();
    E(this, "_config");
    E(this, "_root");
    this._root = this.attachShadow({ mode: "open" });
  }
  setConfig(t) {
    this._config = t, this._render();
  }
  _emit(t) {
    this._config = t, this.dispatchEvent(
      new CustomEvent("config-changed", {
        detail: { config: t },
        bubbles: !0,
        composed: !0
      })
    );
  }
  _updateView(t, o) {
    this._config && this._emit({
      ...this._config,
      view: {
        ...Y,
        ...this._config.view,
        [t]: o
      }
    });
  }
  _render() {
    if (!this._config) return;
    const t = { ...Y, ...this._config.view }, o = this._config.default_layer ?? "lights", a = this._config.show_legend !== !1;
    this._root.innerHTML = `
      <style>
        .editor { display: flex; flex-direction: column; gap: 12px; padding: 8px 0; font: 14px/1.4 var(--paper-font-body1_-_font-family, system-ui, sans-serif); color: var(--primary-text-color); }
        .row { display: grid; grid-template-columns: 110px 1fr 48px; align-items: center; gap: 8px; }
        .row label { color: var(--secondary-text-color); font-size: 13px; }
        .row output { text-align: right; font-variant-numeric: tabular-nums; font-size: 13px; }
        .field { display: flex; align-items: center; justify-content: space-between; gap: 12px; }
        .field label { color: var(--secondary-text-color); font-size: 13px; }
        select, input[type="text"] { padding: 6px 8px; border-radius: 6px; border: 1px solid var(--divider-color, #ccc); background: var(--card-background-color, transparent); color: var(--primary-text-color); font: inherit; }
        .hint { font-size: 12px; color: var(--secondary-text-color); margin: 4px 0 0; }
      </style>
      <div class="editor">
        <div class="field">
          <label for="title">Title (optional)</label>
          <input id="title" type="text" value="${(this._config.title ?? "").replaceAll('"', "&quot;")}" placeholder="None" />
        </div>
        <div class="row">
          <label for="rot">Rotation</label>
          <input id="rot" type="range" min="-180" max="180" step="1" value="${t.rotation}" />
          <output id="rot-out">${t.rotation}°</output>
        </div>
        <div class="row">
          <label for="tilt">Tilt</label>
          <input id="tilt" type="range" min="20" max="70" step="1" value="${t.tilt}" />
          <output id="tilt-out">${t.tilt}°</output>
        </div>
        <div class="row">
          <label for="wall">Wall height</label>
          <input id="wall" type="range" min="10" max="60" step="1" value="${t.wall_height}" />
          <output id="wall-out">${t.wall_height}</output>
        </div>
        <div class="row">
          <label for="lower">Lower offset</label>
          <input id="lower" type="range" min="16" max="80" step="2" value="${t.lower_offset}" />
          <output id="lower-out">${t.lower_offset}</output>
        </div>
        <div class="field">
          <label for="layer">Default layer</label>
          <select id="layer">
            <option value="lights" ${o === "lights" ? "selected" : ""}>Lights</option>
            <option value="temp" ${o === "temp" ? "selected" : ""}>Temperature</option>
            <option value="security" ${o === "security" ? "selected" : ""}>Security</option>
          </select>
        </div>
        <div class="field">
          <label for="legend">Show legend</label>
          <input id="legend" type="checkbox" ${a ? "checked" : ""} />
        </div>
        <p class="hint">Edit rooms, openings, and vehicles in the YAML code editor.</p>
      </div>
    `;
    const c = (m, p, j, f) => {
      const b = this._root.getElementById(m), s = this._root.getElementById(p);
      !b || !s || b.addEventListener("input", () => {
        s.textContent = `${b.value}${f}`, this._updateView(j, Number(b.value));
      });
    };
    c("rot", "rot-out", "rotation", "°"), c("tilt", "tilt-out", "tilt", "°"), c("wall", "wall-out", "wall_height", ""), c("lower", "lower-out", "lower_offset", "");
    const d = this._root.getElementById("title");
    d == null || d.addEventListener("change", () => {
      if (!this._config) return;
      const m = d.value.trim(), p = { ...this._config };
      m ? p.title = m : delete p.title, this._emit(p);
    });
    const l = this._root.getElementById("layer");
    l == null || l.addEventListener("change", () => {
      this._config && this._emit({ ...this._config, default_layer: l.value });
    });
    const h = this._root.getElementById("legend");
    h == null || h.addEventListener("change", () => {
      this._config && this._emit({ ...this._config, show_legend: h.checked });
    });
  }
}
customElements.get("floorplan-3d-card") || customElements.define("floorplan-3d-card", io);
customElements.get("floorplan-3d-card-editor") || customElements.define("floorplan-3d-card-editor", ro);
window.customCards = window.customCards ?? [];
window.customCards.some((i) => i.type === "floorplan-3d-card") || window.customCards.push({
  type: "floorplan-3d-card",
  name: "Floorplan 3D Card",
  description: "Raised-wall SVG floor plan with lights, occupancy, temperature, and openings.",
  preview: !0
});
export {
  io as Floorplan3DCard,
  ro as Floorplan3DCardEditor
};
