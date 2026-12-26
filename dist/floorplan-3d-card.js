var dt = Object.defineProperty;
var pt = (i, o, t) => o in i ? dt(i, o, { enumerable: !0, configurable: !0, writable: !0, value: t }) : i[o] = t;
var E = (i, o, t) => pt(i, typeof o != "symbol" ? o + "" : o, t);
const G = {
  rotation: -9,
  tilt: 46,
  wall_height: 28,
  lower_offset: 46
}, J = 1e-6;
function at(i) {
  return `${Math.round(i[0] * 1e3) / 1e3},${Math.round(i[1] * 1e3) / 1e3}`;
}
function ft(i) {
  let o = 0, t = 0, e = 0;
  const l = i.length;
  for (let c = 0; c < l; c++) {
    const [d, a] = i[c], [u, m] = i[(c + 1) % l], p = d * m - u * a;
    o += p, t += (d + u) * p, e += (a + m) * p;
  }
  if (o /= 2, Math.abs(o) < J) {
    const c = i.reduce((d, a) => [d[0] + a[0], d[1] + a[1]], [0, 0]);
    return [c[0] / Math.max(1, l), c[1] / Math.max(1, l)];
  }
  return [t / (6 * o), e / (6 * o)];
}
function et(i, o, t) {
  const e = t[0] - o[0], l = t[1] - o[1], c = e * e + l * l;
  if (c < J) return null;
  const d = e * (i[1] - o[1]) - l * (i[0] - o[0]);
  if (Math.abs(d) > 1e-4 * Math.sqrt(c)) return null;
  const a = ((i[0] - o[0]) * e + (i[1] - o[1]) * l) / c;
  return a > J && a < 1 - J ? a : null;
}
function ht(i, o, t = [], e = [], l = [], c = [], d = []) {
  const a = /* @__PURE__ */ new Map();
  for (const f of t)
    a.set([...f.rooms].sort().join("|"), f.kind);
  const u = [];
  for (const f of i)
    for (const w of f.polygon) u.push(w);
  const m = /* @__PURE__ */ new Map();
  for (const f of i) {
    const w = f.polygon.length;
    for (let n = 0; n < w; n++) {
      const h = f.polygon[n], _ = f.polygon[(n + 1) % w], C = [0, 1];
      for (const b of u) {
        const y = et(b, h, _);
        y !== null && C.push(y);
      }
      C.sort((b, y) => b - y);
      for (let b = 0; b < C.length - 1; b++) {
        if (C[b + 1] - C[b] < J) continue;
        const y = [h[0] + (_[0] - h[0]) * C[b], h[1] + (_[1] - h[1]) * C[b]], H = [
          h[0] + (_[0] - h[0]) * C[b + 1],
          h[1] + (_[1] - h[1]) * C[b + 1]
        ], s = [at(y), at(H)].sort().join("|");
        let g = m.get(s);
        g || (g = { a: y, b: H, rooms: [] }, m.set(s, g)), g.rooms.push(f);
      }
    }
  }
  let p = [];
  for (const f of m.values()) {
    const w = f.rooms.map((b) => b.id).sort();
    let n = "wall";
    w.length === 2 && (n = a.get(w.join("|")) ?? "wall");
    const h = [(f.a[0] + f.b[0]) / 2, (f.a[1] + f.b[1]) / 2];
    for (const b of e)
      et(h, b.a, b.b) !== null && (n = b.kind);
    const _ = f.rooms.map((b) => (b.level ?? 0) * o), C = f.rooms.length === 1 && !!f.rooms[0].outdoor;
    p.push({
      a: f.a,
      b: f.b,
      kind: C ? "rail" : n,
      zlo: Math.min(..._),
      zhiBase: Math.max(..._),
      rooms: w
    });
  }
  const R = [
    ...l,
    ...d.map((f) => f.segment),
    ...c.filter((f) => f.kind !== "window").map((f) => f.segment)
  ];
  for (const [f, w] of R) {
    const n = [];
    for (const h of p) {
      const _ = et(f, h.a, h.b), C = et(w, h.a, h.b);
      if (_ === null || C === null) {
        n.push(h);
        continue;
      }
      const b = Math.min(_, C), y = Math.max(_, C), H = (s) => [
        h.a[0] + (h.b[0] - h.a[0]) * s,
        h.a[1] + (h.b[1] - h.a[1]) * s
      ];
      n.push({ ...h, b: H(b) }), n.push({ ...h, a: H(y) });
    }
    p = n;
  }
  return p;
}
function ut(i, o = {}, t = 388, e = 6) {
  const l = o.rotation ?? G.rotation, c = o.tilt ?? G.tilt, d = o.wall_height ?? G.wall_height, a = o.lower_offset ?? G.lower_offset;
  let u = 0, m = 0, p = 0;
  for (const Z of i)
    for (const S of Z.polygon)
      u += S[0], m += S[1], p++;
  const R = p > 0 ? u / p : 0, f = p > 0 ? m / p : 0, w = l * Math.PI / 180, n = c * Math.PI / 180, h = Math.cos(w), _ = Math.sin(w), C = Math.cos(n), b = Math.sin(n), y = (Z, S, k = 0) => {
    const j = Z - R, x = S - f, D = j * h - x * _, X = j * _ + x * h;
    return [D, X * C - k * b, X * b + k * C];
  };
  let H = 1 / 0, s = -1 / 0, g = 1 / 0, v = -1 / 0;
  for (const Z of i) {
    const S = (Z.level ?? 0) * a;
    for (const k of Z.polygon)
      for (const j of [S, S + d]) {
        const x = y(k[0], k[1], j);
        x[0] < H && (H = x[0]), x[0] > s && (s = x[0]), x[1] < g && (g = x[1]), x[1] > v && (v = x[1]);
      }
  }
  const V = Math.max(1, s - H), M = Math.max(1, v - g), $ = t / V;
  return {
    project: y,
    screen: (Z, S, k = 0) => {
      const j = y(Z, S, k);
      return [(j[0] - H) * $ + e, (j[1] - g) * $ + e, j[2]];
    },
    width: t + e * 2,
    height: M * $ + e * 2 + 4,
    scale: $,
    tiltRad: n
  };
}
var gt = "M19,7H11V14H3V5H1V20H3V17H21V20H23V11A4,4 0 0,0 19,7M7,13A3,3 0 0,0 10,10A3,3 0 0,0 7,7A3,3 0 0,0 4,10A3,3 0 0,0 7,13Z", mt = "M5,11L6.5,6.5H17.5L19,11M17.5,16A1.5,1.5 0 0,1 16,14.5A1.5,1.5 0 0,1 17.5,13A1.5,1.5 0 0,1 19,14.5A1.5,1.5 0 0,1 17.5,16M6.5,16A1.5,1.5 0 0,1 5,14.5A1.5,1.5 0 0,1 6.5,13A1.5,1.5 0 0,1 8,14.5A1.5,1.5 0 0,1 6.5,16M18.92,6C18.72,5.42 18.16,5 17.5,5H6.5C5.84,5 5.28,5.42 5.08,6L3,12V20A1,1 0 0,0 4,21H5A1,1 0 0,0 6,20V19H18V20A1,1 0 0,0 19,21H20A1,1 0 0,0 21,20V12L18.92,6Z", yt = "M18.92 2C18.72 1.42 18.16 1 17.5 1H6.5C5.84 1 5.29 1.42 5.08 2L3 8V16C3 16.55 3.45 17 4 17H5C5.55 17 6 16.55 6 16V15H18V16C18 16.55 18.45 17 19 17H20C20.55 17 21 16.55 21 16V8L18.92 2M6.5 12C5.67 12 5 11.33 5 10.5S5.67 9 6.5 9 8 9.67 8 10.5 7.33 12 6.5 12M17.5 12C16.67 12 16 11.33 16 10.5S16.67 9 17.5 9 19 9.67 19 10.5 18.33 12 17.5 12M5 7L6.5 2.5H17.5L19 7H5M7 20H11V18L17 21H13V23L7 20Z", vt = "M18.33 7.78A1 1 0 0 0 16.66 8.89A2 2 0 1 1 13 10V7.82A3 3 0 1 0 11 7.82V10A2 2 0 1 1 7.34 8.89A1 1 0 1 0 5.67 7.78A4 4 0 0 0 11 13.46V20A2 2 0 0 0 9 22H15A2 2 0 0 0 13 20V13.46A4 4 0 0 0 18.33 7.78M12 4A1 1 0 1 1 11 5A1 1 0 0 1 12 4Z", $t = "M3 6H21C21.55 6 22 6.45 22 7C22 7.55 21.55 8 21 8V19H19V17H15V19H13V8H5V19H3V8C2.45 8 2 7.55 2 7C2 6.45 2.45 6 3 6M16 10.5V11H18V10.5C18 10.22 17.78 10 17.5 10H16.5C16.22 10 16 10.22 16 10.5M16 14.5V15H18V14.5C18 14.22 17.78 14 17.5 14H16.5C16.22 14 16 14.22 16 14.5Z", bt = "M8,3C6.89,3 6,3.89 6,5V21H18V5C18,3.89 17.11,3 16,3H8M8,5H16V19H8V5M13,11V13H15V11H13Z", xt = "M12,3C10.89,3 10,3.89 10,5H3V19H2V21H22V19H21V5C21,3.89 20.11,3 19,3H12M12,5H19V19H12V5M5,11H7V13H5V11Z", wt = "M3,13A9,9 0 0,0 12,22C12,17 7.97,13 3,13M12,5.5A2.5,2.5 0 0,1 14.5,8A2.5,2.5 0 0,1 12,10.5A2.5,2.5 0 0,1 9.5,8A2.5,2.5 0 0,1 12,5.5M5.6,10.25A2.5,2.5 0 0,0 8.1,12.75C8.63,12.75 9.12,12.58 9.5,12.31C9.5,12.37 9.5,12.43 9.5,12.5A2.5,2.5 0 0,0 12,15A2.5,2.5 0 0,0 14.5,12.5C14.5,12.43 14.5,12.37 14.5,12.31C14.88,12.58 15.37,12.75 15.9,12.75C17.28,12.75 18.4,11.63 18.4,10.25C18.4,9.25 17.81,8.4 16.97,8C17.81,7.6 18.4,6.74 18.4,5.75C18.4,4.37 17.28,3.25 15.9,3.25C15.37,3.25 14.88,3.41 14.5,3.69C14.5,3.63 14.5,3.56 14.5,3.5A2.5,2.5 0 0,0 12,1A2.5,2.5 0 0,0 9.5,3.5C9.5,3.56 9.5,3.63 9.5,3.69C9.12,3.41 8.63,3.25 8.1,3.25A2.5,2.5 0 0,0 5.6,5.75C5.6,6.74 6.19,7.6 7.03,8C6.19,8.4 5.6,9.25 5.6,10.25M12,22A9,9 0 0,0 21,13C16,13 12,17 12,22Z", _t = "M19,20H17V11H7V20H5V9L12,5L19,9V20M8,12H16V14H8V12M8,15H16V17H8V15M16,18V20H8V18H16Z", Ht = "M19,20H17V11H7V20H5V9L12,5L19,9V20M8,12H16V14H8V12Z", Vt = "M12 4A3.5 3.5 0 0 0 8.5 7.5H10.5A1.5 1.5 0 0 1 12 6A1.5 1.5 0 0 1 13.5 7.5A1.5 1.5 0 0 1 12 9C11.45 9 11 9.45 11 10V11.75L2.4 18.2A1 1 0 0 0 3 20H21A1 1 0 0 0 21.6 18.2L13 11.75V10.85A3.5 3.5 0 0 0 15.5 7.5A3.5 3.5 0 0 0 12 4M12 13.5L18 18H6Z", kt = "M11,18H13V16H11V18M12,2A10,10 0 0,0 2,12A10,10 0 0,0 12,22A10,10 0 0,0 22,12A10,10 0 0,0 12,2M12,20C7.59,20 4,16.41 4,12C4,7.59 7.59,4 12,4C16.41,4 20,7.59 20,12C20,16.41 16.41,20 12,20M12,6A4,4 0 0,0 8,10H10A2,2 0 0,1 12,8A2,2 0 0,1 14,10C14,12 11,11.75 11,15H13C13,12.75 16,12.5 16,10A4,4 0 0,0 12,6Z", Mt = "M12,3L2,12H5V20H19V12H22L12,3M10,8H14V18H12V10H10V8Z", At = "M12,2A7,7 0 0,0 5,9C5,11.38 6.19,13.47 8,14.74V17A1,1 0 0,0 9,18H15A1,1 0 0,0 16,17V14.74C17.81,13.47 19,11.38 19,9A7,7 0 0,0 12,2M9,21A1,1 0 0,0 10,22H14A1,1 0 0,0 15,21V20H9V21Z", Ct = "M11 15H6L13 1V9H18L11 23V15Z", Lt = "M12,17A2,2 0 0,0 14,15C14,13.89 13.1,13 12,13A2,2 0 0,0 10,15A2,2 0 0,0 12,17M18,8A2,2 0 0,1 20,10V20A2,2 0 0,1 18,22H6A2,2 0 0,1 4,20V10C4,8.89 4.9,8 6,8H7V6A5,5 0 0,1 12,1A5,5 0 0,1 17,6V8H18M12,3A3,3 0 0,0 9,6V8H15V6A3,3 0 0,0 12,3Z", Tt = "M18 1C15.24 1 13 3.24 13 6V8H4C2.9 8 2 8.89 2 10V20C2 21.11 2.9 22 4 22H16C17.11 22 18 21.11 18 20V10C18 8.9 17.11 8 16 8H15V6C15 4.34 16.34 3 18 3C19.66 3 21 4.34 21 6V8H23V6C23 3.24 20.76 1 18 1M10 13C11.1 13 12 13.89 12 15C12 16.11 11.11 17 10 17C8.9 17 8 16.11 8 15C8 13.9 8.9 13 10 13Z", St = "M10,0.2C9,0.2 8.2,1 8.2,2C8.2,3 9,3.8 10,3.8C11,3.8 11.8,3 11.8,2C11.8,1 11,0.2 10,0.2M15.67,1A7.33,7.33 0 0,0 23,8.33V7A6,6 0 0,1 17,1H15.67M18.33,1C18.33,3.58 20.42,5.67 23,5.67V4.33C21.16,4.33 19.67,2.84 19.67,1H18.33M21,1A2,2 0 0,0 23,3V1H21M7.92,4.03C7.75,4.03 7.58,4.06 7.42,4.11L2,5.8V11H3.8V7.33L5.91,6.67L2,22H3.8L6.67,13.89L9,17V22H10.8V15.59L8.31,11.05L9.04,8.18L10.12,10H15V8.2H11.38L9.38,4.87C9.08,4.37 8.54,4.03 7.92,4.03Z", Et = "M11,13H13V16H16V11H18L12,6L6,11H8V16H11V13M12,1L21,5V11C21,16.55 17.16,21.74 12,23C6.84,21.74 3,16.55 3,11V5L12,1Z", Rt = "M21,14V15C21,16.91 19.93,18.57 18.35,19.41L19,22H17L16.5,20C16.33,20 16.17,20 16,20H8C7.83,20 7.67,20 7.5,20L7,22H5L5.65,19.41C4.07,18.57 3,16.91 3,15V14H2V12H20V5A1,1 0 0,0 19,4C18.5,4 18.12,4.34 18,4.79C18.63,5.33 19,6.13 19,7H13A3,3 0 0,1 16,4C16.06,4 16.11,4 16.17,4C16.58,2.84 17.69,2 19,2A3,3 0 0,1 22,5V14H21V14M19,14H5V15A3,3 0 0,0 8,18H16A3,3 0 0,0 19,15V14Z", Zt = "M11,9H9V2H7V9H5V2H3V9C3,11.12 4.66,12.84 6.75,12.97V22H9.25V12.97C11.34,12.84 13,11.12 13,9V2H11V9M16,6V14H18.5V22H21V2C18.24,2 16,4.24 16,6Z", jt = "M12.5 7C12.5 5.89 13.39 5 14.5 5H18C19.1 5 20 5.9 20 7V9.16C18.84 9.57 18 10.67 18 11.97V14H12.5V7M6 11.96V14H11.5V7C11.5 5.89 10.61 5 9.5 5H6C4.9 5 4 5.9 4 7V9.15C5.16 9.56 6 10.67 6 11.96M20.66 10.03C19.68 10.19 19 11.12 19 12.12V15H5V12C5 10.9 4.11 10 3 10S1 10.9 1 12V17C1 18.1 1.9 19 3 19V21H5V19H19V21H21V19C22.1 19 23 18.1 23 17V12C23 10.79 21.91 9.82 20.66 10.03Z", zt = "M15,5V9H11V13H7V17H3V20H10V16H14V12H18V8H22V5H15Z", Dt = "M6,14H8L11,17H9L6,14M4,4H5V3A1,1 0 0,1 6,2H10A1,1 0 0,1 11,3V4H13V3A1,1 0 0,1 14,2H18A1,1 0 0,1 19,3V4H20A2,2 0 0,1 22,6V19A2,2 0 0,1 20,21V22H17V21H7V22H4V21A2,2 0 0,1 2,19V6A2,2 0 0,1 4,4M18,7A1,1 0 0,1 19,8A1,1 0 0,1 18,9A1,1 0 0,1 17,8A1,1 0 0,1 18,7M14,7A1,1 0 0,1 15,8A1,1 0 0,1 14,9A1,1 0 0,1 13,8A1,1 0 0,1 14,7M20,6H4V10H20V6M4,19H20V12H4V19M6,7A1,1 0 0,1 7,8A1,1 0 0,1 6,9A1,1 0 0,1 5,8A1,1 0 0,1 6,7M13,14H15L18,17H16L13,14Z", It = "M15 13V5A3 3 0 0 0 9 5V13A5 5 0 1 0 15 13M12 4A1 1 0 0 1 13 5V8H11V5A1 1 0 0 1 12 4Z", Bt = "M9,22H17V19.5C19.41,17.87 21,15.12 21,12V4A2,2 0 0,0 19,2H15C13.89,2 13,2.9 13,4V12H3C3,15.09 5,18 9,19.5V22M5.29,14H18.71C18.14,15.91 16.77,17.5 15,18.33V20H11V18.33C9,18 5.86,15.91 5.29,14M15,4H19V12H15V4M16,5V8H18V5H16Z", Pt = "M14.83,11.17C16.39,12.73 16.39,15.27 14.83,16.83C13.27,18.39 10.73,18.39 9.17,16.83L14.83,11.17M6,2H18A2,2 0 0,1 20,4V20A2,2 0 0,1 18,22H6A2,2 0 0,1 4,20V4A2,2 0 0,1 6,2M7,4A1,1 0 0,0 6,5A1,1 0 0,0 7,6A1,1 0 0,0 8,5A1,1 0 0,0 7,4M10,4A1,1 0 0,0 9,5A1,1 0 0,0 10,6A1,1 0 0,0 11,5A1,1 0 0,0 10,4M12,8A6,6 0 0,0 6,14A6,6 0 0,0 12,20A6,6 0 0,0 18,14A6,6 0 0,0 12,8Z", Ot = "M21 20V2H3V20H1V23H23V20M19 4V11H17V4M5 4H7V11H5M5 20V13H7V20M9 20V4H15V20M17 20V13H19V20Z";
const lt = {
  "mdi:bed": gt,
  "mdi:car": mt,
  "mdi:car-electric": yt,
  "mdi:coat-rack": vt,
  "mdi:desk": $t,
  "mdi:door": bt,
  "mdi:door-open": xt,
  "mdi:flower": wt,
  "mdi:garage": _t,
  "mdi:garage-open": Ht,
  "mdi:hanger": Vt,
  "mdi:help-circle-outline": kt,
  "mdi:home-floor-1": Mt,
  "mdi:lightbulb": At,
  "mdi:lightning-bolt": Ct,
  "mdi:lock": Lt,
  "mdi:lock-open-variant": Tt,
  "mdi:motion-sensor": St,
  "mdi:shield-home": Et,
  "mdi:shower": Rt,
  "mdi:silverware-fork-knife": Zt,
  "mdi:sofa": jt,
  "mdi:stairs": zt,
  "mdi:stove": Dt,
  "mdi:thermometer": It,
  "mdi:toilet": Bt,
  "mdi:washing-machine": Pt,
  "mdi:window-open-variant": Ot
};
function ct(i) {
  if (!i) return;
  const o = i.trim();
  if (o in lt) return lt[o];
  if (/^[Mm]\s*-?\d/.test(o)) return o;
}
class Ft {
  constructor(o, t = {}) {
    E(this, "holdMs");
    E(this, "moveThresholdPx");
    E(this, "callbacks");
    E(this, "timer", null);
    E(this, "activeRoom", null);
    E(this, "startX", 0);
    E(this, "startY", 0);
    E(this, "didHold", !1);
    this.callbacks = o, this.holdMs = t.holdMs ?? 500, this.moveThresholdPx = t.moveThresholdPx ?? 10;
  }
  pointerDown(o, t, e) {
    var l, c;
    this.cancel(), this.activeRoom = o, this.startX = t, this.startY = e, this.didHold = !1, (c = (l = this.callbacks).onPressChange) == null || c.call(l, o, !0), this.timer = setTimeout(() => {
      var a, u;
      if (this.timer = null, !this.activeRoom) return;
      const d = this.activeRoom;
      this.didHold = !0, (u = (a = this.callbacks).onPressChange) == null || u.call(a, d, !1), this.callbacks.onHold(d);
    }, this.holdMs);
  }
  pointerMove(o, t) {
    if (!this.activeRoom || !this.timer) return;
    Math.hypot(o - this.startX, t - this.startY) > this.moveThresholdPx && this.cancel();
  }
  pointerUp() {
    const o = this.activeRoom, t = this.didHold;
    this.cancel(), o && !t && this.callbacks.onTap(o);
  }
  cancel() {
    var o, t;
    this.timer !== null && (clearTimeout(this.timer), this.timer = null), this.activeRoom !== null && ((t = (o = this.callbacks).onPressChange) == null || t.call(o, this.activeRoom, !1), this.activeRoom = null), this.didHold = !1;
  }
}
function qt(i = []) {
  return i.filter((o) => o.startsWith("light.") || o.startsWith("switch."));
}
const st = /* @__PURE__ */ new Set(["unknown", "unavailable", ""]);
function Gt(i, o) {
  const t = i.lights ?? [];
  let e = 0, l = -1, c;
  for (const m of t) {
    const p = o[m];
    if (!p || p.state !== "on") continue;
    e++;
    const R = m.startsWith("switch.") ? 255 : typeof p.attributes.brightness == "number" ? p.attributes.brightness : 255;
    R > l && (l = R, c = p);
  }
  if (e === 0 || !c)
    return { on: !1, count: 0, level: 0, rgb: null };
  const d = c.attributes.rgb_color, a = c.attributes.color_mode, u = Array.isArray(d) && d.length === 3 && d.every((m) => typeof m == "number") && a !== "brightness" ? [d[0], d[1], d[2]] : null;
  return {
    on: !0,
    count: e,
    level: Math.max(0.12, Math.min(1, l / 255)),
    rgb: u
  };
}
function Nt(i, o) {
  var l;
  const t = i.occupancy ?? [];
  if (t.length === 0) return "none";
  let e = !1;
  for (const c of t) {
    const d = ((l = o[c]) == null ? void 0 : l.state) ?? "unknown";
    if (d === "on") return "occupied";
    d === "off" && (e = !0);
  }
  return e ? "clear" : "nodata";
}
function Wt(i, o) {
  if (!i.temperature) return { kind: "none" };
  const t = o[i.temperature];
  if (!t || st.has(t.state)) return { kind: "nodata" };
  const e = Number.parseFloat(t.state);
  if (Number.isNaN(e)) return { kind: "nodata" };
  const l = typeof t.attributes.unit_of_measurement == "string" ? t.attributes.unit_of_measurement : "°";
  return { kind: "ok", value: e, unit: l };
}
function Yt(i, o) {
  const t = o[i.entity];
  if (!t || st.has(t.state)) return "nodata";
  const e = t.state.toLowerCase();
  return e === "on" || e === "open" || e === "opening" ? "open" : "closed";
}
function Xt(i, o) {
  const t = o[i.present_entity], e = i.present_state ?? "home";
  if (!!!(t && t.state === e)) return { present: !1, charging: !1 };
  let c = !1;
  if (i.charging_entity) {
    const d = o[i.charging_entity];
    if (d && !st.has(d.state)) {
      const a = d.state.toLowerCase();
      c = a === "on" || a === "charging";
    }
  }
  return { present: !0, charging: c };
}
function Ut(i, o = [62, 77]) {
  const [t, e] = o, l = Math.max(1, e - t), c = Math.max(0, Math.min(1, (i - t) / l)), d = [
    [0, [70, 130, 255]],
    [0.33, [90, 190, 230]],
    [0.53, [110, 200, 120]],
    [0.73, [250, 190, 70]],
    [1, [240, 100, 60]]
  ];
  for (let a = 1; a < d.length; a++) {
    const [u, m] = d[a - 1], [p, R] = d[a];
    if (c <= p) {
      const f = (c - u) / (p - u);
      return [
        Math.round(m[0] + (R[0] - m[0]) * f),
        Math.round(m[1] + (R[1] - m[1]) * f),
        Math.round(m[2] + (R[2] - m[2]) * f)
      ];
    }
  }
  return d[d.length - 1][1];
}
function Kt(i) {
  const o = /* @__PURE__ */ new Set();
  for (const t of i.rooms) {
    for (const e of t.lights ?? []) o.add(e);
    for (const e of t.occupancy ?? []) o.add(e);
    t.temperature && o.add(t.temperature);
  }
  for (const t of i.openings ?? []) o.add(t.entity);
  for (const t of i.vehicles ?? [])
    o.add(t.present_entity), t.charging_entity && o.add(t.charging_entity);
  return [...o];
}
function r(i) {
  return i.toFixed(1);
}
function A(i) {
  return i.map((o) => `${r(o[0])},${r(o[1])}`).join(" ");
}
function W(i) {
  return i.replaceAll("&", "&amp;").replaceAll("<", "&lt;").replaceAll(">", "&gt;").replaceAll('"', "&quot;");
}
function Y(i, o, t) {
  return [i[0] + (o[0] - i[0]) * t, i[1] + (o[1] - i[1]) * t];
}
function nt(i, o, t, e, l) {
  const c = ct(i);
  if (!c) return "";
  const d = e / 24;
  return `<path fill="${l}" transform="translate(${r(o - e / 2)},${r(t - e / 2)}) scale(${d.toFixed(4)})" d="${c}"/>`;
}
function q(i, o) {
  const t = i.replace("#", "");
  if (t.length !== 6) return i;
  const e = Math.min(255, Math.max(0, Math.round(parseInt(t.slice(0, 2), 16) * o))), l = Math.min(255, Math.max(0, Math.round(parseInt(t.slice(2, 4), 16) * o))), c = Math.min(255, Math.max(0, Math.round(parseInt(t.slice(4, 6), 16) * o)));
  return `rgb(${e},${l},${c})`;
}
function Jt(i, o, t, e, l) {
  const c = (i.level ?? 0) * e, d = t * 0.92, [a, u] = i.segment, m = i.style === "double", p = i.color ?? (l ? "#d8dde6" : "#f6f7f9"), R = l ? "#9aa3b2" : "#cfd5df", f = l ? "rgba(60,68,82,0.45)" : "rgba(120,130,148,0.45)", w = l ? "#3b4250" : "#5a4d3c", n = (g, v, V, M) => {
    const $ = Y(a, u, g), L = Y(a, u, v);
    return [o($[0], $[1], c + V), o(L[0], L[1], c + V), o(L[0], L[1], c + M), o($[0], $[1], c + M)];
  }, h = n(0, 1, 0, d), _ = (h[0][2] + h[1][2] + h[2][2] + h[3][2]) / 4 + 0.15, C = Math.hypot(h[1][0] - h[0][0], h[1][1] - h[0][1]), b = Math.hypot(h[3][0] - h[0][0], h[3][1] - h[0][1]), y = Math.abs((h[1][0] - h[0][0]) * (h[3][1] - h[0][1]) - (h[1][1] - h[0][1]) * (h[3][0] - h[0][0])) < Math.max(1, C * b) * 0.22;
  let H = `<polygon points="${A(h)}" fill="${p}" stroke="${R}" stroke-width="1.2" stroke-linejoin="round"/>`;
  H += `<line x1="${r(h[3][0])}" y1="${r(h[3][1])}" x2="${r(h[2][0])}" y2="${r(h[2][1])}" stroke="${p}" stroke-width="${y ? "4.6" : "2.4"}" stroke-linecap="butt"/>`, H += `<line x1="${r(h[3][0])}" y1="${r(h[3][1])}" x2="${r(h[2][0])}" y2="${r(h[2][1])}" stroke="${R}" stroke-width="1.2" stroke-linecap="round"/>`;
  const s = m ? [[0.03, 0.485], [0.515, 0.97]] : [[0.05, 0.95]];
  for (const [g, v] of s) {
    const V = n(g + (v - g) * 0.18, v - (v - g) * 0.18, d * 0.56, d * 0.86), M = n(g + (v - g) * 0.18, v - (v - g) * 0.18, d * 0.12, d * 0.44);
    H += `<polygon points="${A(V)}" fill="none" stroke="${f}" stroke-width="0.8"/>`, H += `<polygon points="${A(M)}" fill="none" stroke="${f}" stroke-width="0.8"/>`;
  }
  if (m) {
    const g = Y(a, u, 0.5), v = o(g[0], g[1], c), V = o(g[0], g[1], c + d);
    H += `<line x1="${r(v[0])}" y1="${r(v[1])}" x2="${r(V[0])}" y2="${r(V[1])}" stroke="${l ? "#4c5566" : "#8b94a5"}" stroke-width="${y ? "1.6" : "1"}"/>`;
    const M = Y(a, u, 0.43), $ = Y(a, u, 0.57), L = o(M[0], M[1], c + (y ? d : d * 0.48)), Z = o($[0], $[1], c + (y ? d : d * 0.48));
    H += `<circle cx="${r(L[0])}" cy="${r(L[1])}" r="1.4" fill="${w}"/>`, H += `<circle cx="${r(Z[0])}" cy="${r(Z[1])}" r="1.4" fill="${w}"/>`;
  } else {
    const g = Y(a, u, 0.82), v = o(g[0], g[1], c + (y ? d : d * 0.48));
    H += `<circle cx="${r(v[0])}" cy="${r(v[1])}" r="1.3" fill="${w}"/>`;
  }
  return { depth: _, svg: `<g class="wall" aria-hidden="true">${H}</g>` };
}
function Qt(i, o, t, e, l) {
  const c = (i.level ?? 0) * e, d = c + t * (i.sill ?? 0.28), a = c + t * (i.top ?? 0.88), [u, m] = i.segment, p = [o(u[0], u[1], d), o(m[0], m[1], d), o(m[0], m[1], a), o(u[0], u[1], a)], R = (p[0][2] + p[1][2] + p[2][2] + p[3][2]) / 4 + 0.35, f = l ? "rgba(130,190,245,0.45)" : "rgba(145,205,250,0.62)", w = l ? "#74b9ff" : "#5aa9e6", n = l ? "#c7d1e0" : "#ffffff", h = Math.hypot(m[0] - u[0], m[1] - u[1]), _ = i.panes ?? (h >= 48 ? 2 : 1), C = Math.hypot(p[1][0] - p[0][0], p[1][1] - p[0][1]), b = Math.hypot(p[3][0] - p[0][0], p[3][1] - p[0][1]), y = Math.abs((p[1][0] - p[0][0]) * (p[3][1] - p[0][1]) - (p[1][1] - p[0][1]) * (p[3][0] - p[0][0])) < Math.max(1, C * b) * 0.22;
  let H = `<polygon points="${A(p)}" fill="${f}" stroke="${n}" stroke-width="1.4" stroke-linejoin="round"/>`;
  if (y) {
    H += `<line x1="${r(p[3][0])}" y1="${r(p[3][1])}" x2="${r(p[2][0])}" y2="${r(p[2][1])}" stroke="${n}" stroke-width="5.2" stroke-linecap="butt"/>`, H += `<line x1="${r(p[3][0])}" y1="${r(p[3][1])}" x2="${r(p[2][0])}" y2="${r(p[2][1])}" stroke="${w}" stroke-width="2.8" stroke-linecap="butt"/>`;
    for (let s = 1; s < _; s++) {
      const g = Y(u, m, s / _), v = o(g[0], g[1], a);
      H += `<circle cx="${r(v[0])}" cy="${r(v[1])}" r="1.4" fill="${n}"/>`;
    }
  } else {
    H += `<line x1="${r(p[0][0])}" y1="${r(p[0][1])}" x2="${r(p[1][0])}" y2="${r(p[1][1])}" stroke="${n}" stroke-width="2" stroke-linecap="round"/>`;
    for (let s = 1; s < _; s++) {
      const g = Y(u, m, s / _), v = o(g[0], g[1], d), V = o(g[0], g[1], a);
      H += `<line x1="${r(v[0])}" y1="${r(v[1])}" x2="${r(V[0])}" y2="${r(V[1])}" stroke="${n}" stroke-width="1.1"/>`;
    }
  }
  return { depth: R, svg: `<g class="wall" aria-hidden="true">${H}</g>` };
}
function te(i, o, t, e, l, c) {
  const d = (i.level ?? -1) * e, a = i.width ?? 68, u = i.length ?? 160, [m, p] = i.at, R = i.facing === "south" ? -1 : 1, f = i.color ?? (l ? "#6d7788" : "#8d95a3"), w = (i.body_style ?? "suv") === "suv", n = (F, Q, tt = 2) => t(m + F * (a / 2), p - Q * R * (u / 2), d + tt), h = `car-${c}-${W(i.id)}`, _ = `<linearGradient id="${h}" x1="0%" y1="0%" x2="100%" y2="100%"><stop offset="0%" stop-color="${q(f, 1.16)}"/><stop offset="50%" stop-color="${f}"/><stop offset="100%" stop-color="${q(f, 0.78)}"/></linearGradient>`, C = [
    n(-1.06, 0.94, 0.5),
    n(1.06, 0.94, 0.5),
    n(1.06, -0.96, 0.5),
    n(-1.06, -0.96, 0.5)
  ], b = [
    n(-0.74, 1, 2),
    n(0.74, 1, 2),
    n(0.96, 0.86, 2),
    n(1, 0.52, 2),
    n(1, -0.78, 2),
    n(0.92, -0.96, 2),
    n(0.76, -1, 2),
    n(-0.76, -1, 2),
    n(-0.92, -0.96, 2),
    n(-1, -0.78, 2),
    n(-1, 0.52, 2),
    n(-0.96, 0.86, 2)
  ], y = 8, H = w ? [n(-0.68, 0.24, y), n(0.68, 0.24, y), n(0.68, -0.74, y), n(-0.68, -0.74, y)] : [n(-0.66, 0.16, y), n(0.66, 0.16, y), n(0.64, -0.52, y), n(-0.64, -0.52, y)], s = [
    n(-0.78, 0.5, 4),
    n(0.78, 0.5, 4),
    n(0.68, 0.24, y),
    n(-0.68, 0.24, y)
  ], g = w ? [n(-0.68, -0.74, y), n(0.68, -0.74, y), n(0.78, -0.9, 4.5), n(-0.78, -0.9, 4.5)] : [n(-0.64, -0.52, y), n(0.64, -0.52, y), n(0.76, -0.82, 4), n(-0.76, -0.82, 4)], v = [n(-0.88, 0.42, 4), n(-0.68, 0.22, y), n(-0.68, -0.72, y), n(-0.88, -0.82, 4.5)], V = [n(0.88, 0.42, 4), n(0.68, 0.22, y), n(0.68, -0.72, y), n(0.88, -0.82, 4.5)], M = [n(-1, 0.4, 4), n(-1.18, 0.34, 4), n(-1.16, 0.26, 4), n(-1, 0.3, 4)], $ = [n(1, 0.4, 4), n(1.18, 0.34, 4), n(1.16, 0.26, 4), n(1, 0.3, 4)], L = [n(-0.82, 0.96, 3), n(-0.46, 0.99, 3), n(-0.5, 0.91, 3), n(-0.86, 0.87, 3)], Z = [n(0.82, 0.96, 3), n(0.46, 0.99, 3), n(0.5, 0.91, 3), n(0.86, 0.87, 3)], S = [n(-0.84, -0.96, 3), n(-0.48, -0.99, 3), n(-0.5, -0.92, 3), n(-0.88, -0.89, 3)], k = [n(0.84, -0.96, 3), n(0.48, -0.99, 3), n(0.5, -0.92, 3), n(0.88, -0.89, 3)], j = n(-0.46, 0.88, 3.2), x = n(-0.54, 0.52, 4.2), D = n(0.46, 0.88, 3.2), X = n(0.54, 0.52, 4.2), K = n(-0.58, 0.16, y + 0.5), z = n(-0.58, -0.68, y + 0.5), I = n(0.58, 0.16, y + 0.5), B = n(0.58, -0.68, y + 0.5), P = l ? "#1c2330" : "#2c384a", O = q(f, 0.58), N = n(0, -0.22, y + 0.5), U = n(0, -0.44, y + 0.5);
  let T = '<g class="labels" aria-hidden="true">';
  return T += `<polygon points="${A(C)}" fill="rgba(0,0,0,${l ? "0.42" : "0.22"})"/>`, T += `<polygon points="${A(M)}" fill="${q(f, 0.88)}" stroke="${O}" stroke-width="0.7"/>`, T += `<polygon points="${A($)}" fill="${q(f, 0.88)}" stroke="${O}" stroke-width="0.7"/>`, T += `<polygon points="${A(b)}" fill="url(#${h})" stroke="${O}" stroke-width="1.1" stroke-linejoin="round"/>`, T += `<line x1="${r(j[0])}" y1="${r(j[1])}" x2="${r(x[0])}" y2="${r(x[1])}" stroke="${q(f, 0.72)}" stroke-width="0.8" opacity="0.65"/>`, T += `<line x1="${r(D[0])}" y1="${r(D[1])}" x2="${r(X[0])}" y2="${r(X[1])}" stroke="${q(f, 0.72)}" stroke-width="0.8" opacity="0.65"/>`, T += `<polygon points="${A(L)}" fill="#fff8dc" opacity="0.9"/>`, T += `<polygon points="${A(Z)}" fill="#fff8dc" opacity="0.9"/>`, T += `<polygon points="${A(S)}" fill="#d93829" opacity="0.88"/>`, T += `<polygon points="${A(k)}" fill="#d93829" opacity="0.88"/>`, T += `<polygon points="${A(s)}" fill="${P}" opacity="0.92"/>`, T += `<polygon points="${A(g)}" fill="${P}" opacity="0.9"/>`, T += `<polygon points="${A(v)}" fill="${P}" opacity="0.78"/>`, T += `<polygon points="${A(V)}" fill="${P}" opacity="0.78"/>`, T += `<polygon points="${A(H)}" fill="${q(f, 1.08)}" stroke="${q(f, 0.75)}" stroke-width="0.8"/>`, w && (T += `<line x1="${r(K[0])}" y1="${r(K[1])}" x2="${r(z[0])}" y2="${r(z[1])}" stroke="#333a45" stroke-width="1.3" stroke-linecap="round" opacity="0.8"/>`, T += `<line x1="${r(I[0])}" y1="${r(I[1])}" x2="${r(B[0])}" y2="${r(B[1])}" stroke="#333a45" stroke-width="1.3" stroke-linecap="round" opacity="0.8"/>`), T += `<text class="lbl sm" x="${r(N[0])}" y="${r(N[1])}" text-anchor="middle" style="fill:${l ? "#1c2230" : "#222834"};stroke:rgba(255,255,255,0.65);stroke-width:2px">${W(i.name)}</text>`, o && (T += nt("mdi:lightning-bolt", U[0], U[1], 15, "#f59f00")), T += "</g>", { defs: _, svg: T };
}
function ee(i) {
  const { config: o, states: t, layer: e, projector: l, walls: c, darkMode: d, uid: a } = i, u = { ...G, ...o.view }, m = u.wall_height, p = u.lower_offset, R = o.temp_range ?? [62, 77], f = l.screen;
  let w = `<pattern id="hatch-${a}" width="6" height="6" patternUnits="userSpaceOnUse" patternTransform="rotate(45)"><rect width="6" height="6" fill="transparent"/><line x1="0" y1="0" x2="0" y2="6" stroke="var(--fp-nodata)" stroke-width="1.6" opacity="0.55"/></pattern>`, n = "", h = "", _ = "";
  const C = [...o.rooms].sort((s, g) => (s.level ?? 0) - (g.level ?? 0));
  for (const s of C) {
    const g = (s.level ?? 0) * p, v = s.polygon.map((z) => f(z[0], z[1], g)), V = s.outdoor ? "var(--fp-floor-out)" : s.utility ? "var(--fp-floor-util)" : s.level ? "var(--fp-floor-lower)" : "var(--fp-floor)", M = Gt(s, t), $ = Nt(s, t), L = Wt(s, t), Z = ft(s.polygon), S = f(Z[0], Z[1], g);
    let k = "";
    if (s.stairs && s.polygon.length === 4) {
      const z = s.polygon.map((F) => F[1]), I = s.polygon.map((F) => F[0]), B = Math.min(...z), P = Math.max(...z), O = Math.min(...I), N = Math.max(...I), U = [
        f(O, B, g),
        f(N, B, g),
        f(N, P, g - p),
        f(O, P, g - p)
      ];
      k += `<polygon class="floor" points="${A(U)}" fill="${V}" stroke="none"/>`;
      const T = 9;
      for (let F = 0; F <= T; F++) {
        const Q = B + (P - B) * F / T, tt = g - p * F / T, it = f(O, Q, tt), rt = f(N, Q, tt);
        k += `<line x1="${r(it[0])}" y1="${r(it[1])}" x2="${r(rt[0])}" y2="${r(rt[1])}" stroke="var(--fp-wall-dark)" stroke-width="1.2"/>`;
      }
    } else
      k += `<polygon class="floor" points="${A(v)}" fill="${V}" stroke="none"/>`;
    if (e === "lights" && M.on) {
      const z = M.rgb ? M.rgb.join(",") : "255,196,100", I = `g-${a}-${W(s.id)}`;
      w += `<radialGradient id="${I}" cx="50%" cy="50%" r="70%"><stop offset="0" stop-color="rgb(${z})" stop-opacity="${(0.35 + 0.6 * M.level).toFixed(2)}"/><stop offset="1" stop-color="rgb(${z})" stop-opacity="${(0.12 + 0.28 * M.level).toFixed(2)}"/></radialGradient>`, k += `<polygon points="${A(v)}" fill="url(#${I})"/>`;
    }
    if (e === "temp")
      if (L.kind === "ok") {
        const z = Ut(L.value, R).join(",");
        k += `<polygon points="${A(v)}" fill="rgb(${z})" fill-opacity="${d ? "0.45" : "0.38"}"/>`;
      } else L.kind === "nodata" && (k += `<polygon points="${A(v)}" fill="url(#hatch-${a})"/>`);
    if (e === "security" && (k += `<polygon points="${A(v)}" fill="var(--fp-card)" fill-opacity="0.35"/>`), e !== "temp")
      if ($ === "occupied") {
        const z = s.polygon.map((U) => U[0]), I = Math.max(...z) - Math.min(...z), B = Math.min(26, Math.max(10, I * l.scale * 0.32)), P = B * Math.cos(l.tiltRad) + 3, O = `o-${a}-${W(s.id)}`;
        w += `<radialGradient id="${O}"><stop offset="0" stop-color="var(--fp-accent)" stop-opacity="0.55"/><stop offset="1" stop-color="var(--fp-accent)" stop-opacity="0"/></radialGradient>`;
        const N = s.small ? S[1] : S[1] + 12;
        k += `<ellipse class="pulse" cx="${r(S[0])}" cy="${r(N)}" rx="${r(B)}" ry="${r(P)}" fill="url(#${O})"/>`;
      } else $ === "nodata" && (k += `<polygon points="${A(v)}" fill="url(#hatch-${a})"/>`);
    const j = !s.utility, x = s.label_at ? f(s.label_at[0], s.label_at[1], g) : S, D = [s.name];
    (s.lights ?? []).length > 0 && D.push(M.on ? `lights on ${Math.round(M.level * 100)}%` : "lights off"), $ === "occupied" ? D.push("occupied") : $ === "clear" ? D.push("empty") : $ === "nodata" && D.push("occupancy no data"), L.kind === "ok" ? D.push(`${Math.round(L.value)} degrees`) : L.kind === "nodata" && D.push("temperature no data");
    const X = j && s.small ? `<circle class="hit" cx="${r(x[0])}" cy="${r(x[1])}" r="23"/>` : "", K = j ? `<g class="room" tabindex="0" role="button" aria-label="${W(D.join(", "))}" data-room="${W(s.id)}">${k}${X}</g>` : `<g aria-hidden="true">${k}</g>`;
    if ((s.level ?? 0) < 0 ? n += K : h += K, !s.no_label && !s.utility) {
      const z = e === "lights" && M.on;
      if (s.small || s.stairs)
        if (s.icon) {
          const I = x[1] - (e === "temp" && L.kind !== "none" ? 6 : 0);
          _ += nt(s.icon, x[0], I, 18, z ? "#d98c00" : "var(--fp-muted)");
        } else s.label && (_ += `<text class="lbl sm" x="${r(x[0])}" y="${r(x[1] + 4)}" text-anchor="middle">${W(s.label)}</text>`);
      else
        _ += `<text class="lbl" x="${r(x[0])}" y="${r(x[1] - 2)}" text-anchor="middle">${W(s.label ?? s.name)}</text>`;
      if (e === "temp" && L.kind !== "none") {
        const I = L.kind === "ok" ? `${Math.round(L.value)}°` : "no data";
        _ += `<text class="lbl temp" x="${r(x[0])}" y="${r(x[1] + (s.small ? 16 : 12))}" text-anchor="middle">${I}</text>`;
      } else e === "lights" && !s.small && M.on && M.count > 0 && (_ += `<text class="lbl temp" x="${r(x[0])}" y="${r(x[1] + 11)}" text-anchor="middle">${Math.round(M.level * 100)}%</text>`);
      $ === "nodata" && e !== "temp" && (_ += nt(
        "mdi:help-circle-outline",
        x[0] + (s.small ? 13 : 30),
        x[1] - (s.small ? 10 : 6),
        13,
        "var(--fp-nodata)"
      ));
    }
  }
  let b = "";
  for (const s of o.vehicles ?? []) {
    const g = Xt(s, t);
    if (!g.present) continue;
    const v = te(s, g.charging, f, p, d, a);
    w += v.defs, b += v.svg;
  }
  const y = [], H = [-0.6, -0.8];
  for (const s of c) {
    if (s.kind === "open")
      continue;
    const g = s.kind === "low" ? m * 0.4 : s.kind === "rail" ? m * 0.35 : m, v = s.zhiBase + g, V = [
      f(s.a[0], s.a[1], s.zlo),
      f(s.b[0], s.b[1], s.zlo),
      f(s.b[0], s.b[1], v),
      f(s.a[0], s.a[1], v)
    ], M = s.b[0] - s.a[0], $ = s.b[1] - s.a[1], L = Math.hypot(M, $) || 1, S = Math.abs((-$ * H[0] + M * H[1]) / L) > 0.6 ? "var(--fp-wall)" : "var(--fp-wall-dark)", k = (V[0][2] + V[1][2] + V[2][2] + V[3][2]) / 4;
    y.push({
      depth: k,
      svg: `<g class="wall"><polygon points="${A(V)}" fill="${S}" fill-opacity="${s.kind === "rail" ? "0.55" : "0.85"}"/><line x1="${r(V[3][0])}" y1="${r(V[3][1])}" x2="${r(V[2][0])}" y2="${r(V[2][1])}" stroke="var(--fp-cap)" stroke-width="${s.kind === "rail" ? "1.2" : "2"}" stroke-linecap="round"/></g>`
    });
  }
  for (const s of o.doors ?? [])
    y.push(Jt(s, f, m, p, d));
  for (const s of o.windows ?? [])
    y.push(Qt(s, f, m, p, d));
  for (const s of o.openings ?? []) {
    const g = (s.level ?? 0) * p, v = Yt(s, t), V = s.kind === "window" ? g + m * 0.28 : g, M = s.kind === "window" ? g + m * 0.88 : g + m * (s.kind === "garage" ? 0.8 : 0.9), $ = [
      f(s.segment[0][0], s.segment[0][1], V),
      f(s.segment[1][0], s.segment[1][1], V),
      f(s.segment[1][0], s.segment[1][1], M),
      f(s.segment[0][0], s.segment[0][1], M)
    ], L = ($[0][2] + $[2][2]) / 2 + 0.5, Z = e === "security" || v === "open", S = v === "open" ? "var(--fp-warn)" : v === "nodata" ? "var(--fp-nodata)" : "var(--fp-ok)";
    let k = "";
    if (s.kind === "window" && !Z && v === "closed") {
      const j = d ? "rgba(130,190,245,0.42)" : "rgba(145,205,250,0.58)", x = d ? "#c7d1e0" : "#ffffff";
      k += `<polygon points="${A($)}" fill="${j}" stroke="${x}" stroke-width="1.4" stroke-linejoin="round"/>`, k += `<line x1="${r($[0][0])}" y1="${r($[0][1])}" x2="${r($[1][0])}" y2="${r($[1][1])}" stroke="${x}" stroke-width="2" stroke-linecap="round"/>`;
    } else if (v === "open" && s.kind !== "window")
      k += `<polygon points="${A($)}" fill="${S}" fill-opacity="0.18" stroke="${S}" stroke-width="2"/>`;
    else {
      const j = v === "open" ? "0.9" : Z ? "0.7" : "0.35";
      k += `<polygon points="${A($)}" fill="${S}" fill-opacity="${j}"/>`;
    }
    if (Z) {
      const j = ($[2][0] + $[3][0]) / 2, x = ($[2][1] + $[3][1]) / 2 - 8, D = v === "open" ? "Open" : v === "nodata" ? "?" : "✓";
      k += `<text class="lbl sm" x="${r(j)}" y="${r(x)}" text-anchor="middle" style="fill:${S}">${D}</text>`;
    }
    y.push({ depth: L, svg: `<g class="wall" aria-hidden="true">${k}</g>` });
  }
  return y.sort((s, g) => s.depth - g.depth), `<svg class="plan" viewBox="0 0 ${r(l.width)} ${r(l.height)}" role="group" aria-label="Floor plan, ${e} layer"><defs>${w}</defs>` + n + b + h + y.map((s) => s.svg).join("") + `<g class="labels">${_}</g></svg>`;
}
let oe = 0;
function ot(i) {
  return `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="${ct(i) ?? ""}"/></svg>`;
}
const ne = {
  lights: '<span><i style="background:rgb(255,196,100)"></i>Light on</span><span><i style="background:var(--fp-accent);opacity:0.65"></i>Occupied</span><span><i style="background:repeating-linear-gradient(45deg,var(--fp-nodata) 0 2px,transparent 2px 5px)"></i>No data</span>',
  temp: '<span><i style="background:rgb(70,130,255)"></i>Cool</span><span><i style="background:rgb(110,200,120)"></i>Mid</span><span><i style="background:rgb(240,100,60)"></i>Warm</span><span><i style="background:repeating-linear-gradient(45deg,var(--fp-nodata) 0 2px,transparent 2px 5px)"></i>No data</span>',
  security: '<span><i style="background:var(--fp-ok)"></i>Closed</span><span><i style="background:var(--fp-warn)"></i>Open</span><span><i style="background:var(--fp-nodata)"></i>No data</span>'
};
class se extends HTMLElement {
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
    this._uid = `fp${++oe}`, this._root = this.attachShadow({ mode: "open" }), this._tapHold = new Ft({
      onTap: (t) => this._handleTap(t),
      onHold: (t) => this._handleHold(t),
      onPressChange: (t, e) => {
        const l = this._root.querySelector(`[data-room="${CSS.escape(t)}"]`);
        l == null || l.classList.toggle("pressing", e);
      }
    });
  }
  static getConfigElement() {
    return document.createElement("floorplan-3d-card-editor");
  }
  static getStubConfig() {
    return {
      type: "custom:floorplan-3d-card",
      view: { ...G },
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
    const e = { ...G, ...t.view };
    this._walls = ht(
      t.rooms,
      e.lower_offset,
      t.edges ?? [],
      t.segment_overrides ?? [],
      t.doorways ?? [],
      t.openings ?? [],
      t.doors ?? []
    ), this._projector = ut(t.rooms, e), this._entities = Kt(t), this._layer = t.default_layer ?? "lights", this._lastSig = "", this._shellBuilt = !1, this._render();
  }
  set hass(t) {
    if (this._hass = t, !this._config) return;
    const e = this._computeStateSignature(t);
    e !== this._lastSig && (this._lastSig = e, this._renderPlan());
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
    var t, e;
    return (t = this._hass) != null && t.themes && typeof this._hass.themes.darkMode == "boolean" ? this._hass.themes.darkMode : ((e = window.matchMedia) == null ? void 0 : e.call(window, "(prefers-color-scheme: dark)").matches) ?? !1;
  }
  _computeStateSignature(t) {
    const e = [this._isDark() ? "d" : "l", this._layer];
    for (const l of this._entities) {
      const c = t.states[l];
      if (!c)
        e.push(`${l}:-`);
      else {
        const d = c.attributes.brightness ?? "", a = Array.isArray(c.attributes.rgb_color) ? c.attributes.rgb_color.join(",") : "";
        e.push(`${l}:${c.state}:${d}:${a}`);
      }
    }
    return e.join("|");
  }
  _render() {
    this._config && (this._shellBuilt || (this._buildShell(), this._shellBuilt = !0), this._renderPlan());
  }
  _buildShell() {
    var c, d;
    const t = (c = this._config) == null ? void 0 : c.title, e = ((d = this._config) == null ? void 0 : d.show_legend) !== !1;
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
          <button type="button" data-layer="lights" aria-pressed="true">${ot("mdi:lightbulb")}Lights</button>
          <button type="button" data-layer="temp" aria-pressed="false">${ot("mdi:thermometer")}Temp</button>
          <button type="button" data-layer="security" aria-pressed="false">${ot("mdi:shield-home")}Security</button>
        </div>
        <div class="plan-host"></div>
        ${e ? '<div class="legend"></div>' : ""}
        <div class="toast" role="status" aria-live="polite"></div>
      </ha-card>
    `, this._root.querySelectorAll(".seg button").forEach((a) => {
      a.addEventListener("click", () => {
        const u = a.dataset.layer;
        !u || u === this._layer || (this._layer = u, this._lastSig = "", this._renderPlan());
      });
    });
    const l = this._root.querySelector(".plan-host");
    l && (l.addEventListener("pointerdown", (a) => {
      var m;
      if (a.button !== 0 && a.pointerType === "mouse") return;
      const u = (m = a.target) == null ? void 0 : m.closest(".room");
      u != null && u.dataset.room && this._tapHold.pointerDown(u.dataset.room, a.clientX, a.clientY);
    }), l.addEventListener("pointermove", (a) => {
      this._tapHold.pointerMove(a.clientX, a.clientY);
    }), l.addEventListener("pointerup", () => {
      this._tapHold.pointerUp();
    }), l.addEventListener("pointercancel", () => {
      this._tapHold.cancel();
    }), l.addEventListener("contextmenu", (a) => {
      var u;
      (u = a.target) != null && u.closest(".room") && a.preventDefault();
    }), l.addEventListener("keydown", (a) => {
      var m;
      const u = (m = a.target) == null ? void 0 : m.closest(".room");
      u != null && u.dataset.room && (a.key === "Enter" || a.key === " " ? (a.preventDefault(), this._handleTap(u.dataset.room)) : (a.key === "l" || a.key === "L") && (a.preventDefault(), this._handleHold(u.dataset.room)));
    }));
  }
  _renderPlan() {
    var c;
    if (!this._config || !this._projector) return;
    const t = this._isDark();
    this.toggleAttribute("data-dark", t), this._root.querySelectorAll(".seg button").forEach((d) => {
      d.setAttribute("aria-pressed", String(d.dataset.layer === this._layer));
    });
    const e = this._root.querySelector(".plan-host");
    e && (e.innerHTML = ee({
      config: this._config,
      states: ((c = this._hass) == null ? void 0 : c.states) ?? {},
      layer: this._layer,
      projector: this._projector,
      walls: this._walls,
      darkMode: t,
      uid: this._uid
    }));
    const l = this._root.querySelector(".legend");
    l && (l.innerHTML = ne[this._layer]);
  }
  _findRoom(t) {
    var e;
    return (e = this._config) == null ? void 0 : e.rooms.find((l) => l.id === t);
  }
  _handleTap(t) {
    const e = this._findRoom(t);
    if (e) {
      if (e.tap_action) {
        this._executeAction(e.tap_action, e);
        return;
      }
      this._navigate(`#${e.id}`);
    }
  }
  _handleHold(t) {
    const e = this._findRoom(t);
    if (e) {
      if (e.hold_action) {
        this._executeAction(e.hold_action, e);
        return;
      }
      this._toggleRoomLights(e);
    }
  }
  _toggleRoomLights(t) {
    if (!this._hass) return;
    const e = qt(t.lights);
    if (e.length === 0) {
      this._showToast(`${t.name}: no lights`);
      return;
    }
    const l = e.some((d) => {
      var a, u;
      return ((u = (a = this._hass) == null ? void 0 : a.states[d]) == null ? void 0 : u.state) === "on";
    }), c = l ? "turn_off" : "turn_on";
    this._hass.callService("homeassistant", c, { entity_id: e }), typeof navigator < "u" && typeof navigator.vibrate == "function" && navigator.vibrate(30), this._showToast(`${t.name} lights ${l ? "off" : "on"}`);
  }
  _executeAction(t, e) {
    var l;
    switch (t.action) {
      case "none":
        return;
      case "navigate":
        t.navigation_path && this._navigate(t.navigation_path);
        return;
      case "more-info": {
        const c = t.entity ?? ((l = e.lights) == null ? void 0 : l[0]) ?? e.temperature;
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
        this._toggleRoomLights(e);
        return;
      case "call-service":
      case "perform-action": {
        if (!this._hass) return;
        const c = t.perform_action ?? t.service;
        if (!c || !c.includes(".")) return;
        const [d, a] = c.split(".", 2);
        this._hass.callService(
          d,
          a,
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
    const e = this._root.querySelector(".toast");
    e && (e.textContent = t, e.classList.add("show"), this._toastTimer !== null && clearTimeout(this._toastTimer), this._toastTimer = setTimeout(() => {
      e.classList.remove("show"), this._toastTimer = null;
    }, 1400));
  }
}
class ie extends HTMLElement {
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
  _updateView(t, e) {
    this._config && this._emit({
      ...this._config,
      view: {
        ...G,
        ...this._config.view,
        [t]: e
      }
    });
  }
  _render() {
    if (!this._config) return;
    const t = { ...G, ...this._config.view }, e = this._config.default_layer ?? "lights", l = this._config.show_legend !== !1;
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
            <option value="lights" ${e === "lights" ? "selected" : ""}>Lights</option>
            <option value="temp" ${e === "temp" ? "selected" : ""}>Temperature</option>
            <option value="security" ${e === "security" ? "selected" : ""}>Security</option>
          </select>
        </div>
        <div class="field">
          <label for="legend">Show legend</label>
          <input id="legend" type="checkbox" ${l ? "checked" : ""} />
        </div>
        <p class="hint">Edit rooms, openings, and vehicles in the YAML code editor.</p>
      </div>
    `;
    const c = (m, p, R, f) => {
      const w = this._root.getElementById(m), n = this._root.getElementById(p);
      !w || !n || w.addEventListener("input", () => {
        n.textContent = `${w.value}${f}`, this._updateView(R, Number(w.value));
      });
    };
    c("rot", "rot-out", "rotation", "°"), c("tilt", "tilt-out", "tilt", "°"), c("wall", "wall-out", "wall_height", ""), c("lower", "lower-out", "lower_offset", "");
    const d = this._root.getElementById("title");
    d == null || d.addEventListener("change", () => {
      if (!this._config) return;
      const m = d.value.trim(), p = { ...this._config };
      m ? p.title = m : delete p.title, this._emit(p);
    });
    const a = this._root.getElementById("layer");
    a == null || a.addEventListener("change", () => {
      this._config && this._emit({ ...this._config, default_layer: a.value });
    });
    const u = this._root.getElementById("legend");
    u == null || u.addEventListener("change", () => {
      this._config && this._emit({ ...this._config, show_legend: u.checked });
    });
  }
}
customElements.get("floorplan-3d-card") || customElements.define("floorplan-3d-card", se);
customElements.get("floorplan-3d-card-editor") || customElements.define("floorplan-3d-card-editor", ie);
window.customCards = window.customCards ?? [];
window.customCards.some((i) => i.type === "floorplan-3d-card") || window.customCards.push({
  type: "floorplan-3d-card",
  name: "Floorplan 3D Card",
  description: "Raised-wall SVG floor plan with lights, occupancy, temperature, and openings.",
  preview: !0
});
export {
  se as Floorplan3DCard,
  ie as Floorplan3DCardEditor
};
