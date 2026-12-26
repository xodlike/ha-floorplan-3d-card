var lt = Object.defineProperty;
var ct = (s, n, t) => n in s ? lt(s, n, { enumerable: !0, configurable: !0, writable: !0, value: t }) : s[n] = t;
var $ = (s, n, t) => ct(s, typeof n != "symbol" ? n + "" : n, t);
const D = {
  rotation: -9,
  tilt: 46,
  wall_height: 28,
  lower_offset: 46
}, Y = 1e-6;
function st(s) {
  return `${Math.round(s[0] * 1e3) / 1e3},${Math.round(s[1] * 1e3) / 1e3}`;
}
function dt(s) {
  let n = 0, t = 0, e = 0;
  const r = s.length;
  for (let a = 0; a < r; a++) {
    const [l, i] = s[a], [d, p] = s[(a + 1) % r], g = l * p - d * i;
    n += g, t += (l + d) * g, e += (i + p) * g;
  }
  if (n /= 2, Math.abs(n) < Y) {
    const a = s.reduce((l, i) => [l[0] + i[0], l[1] + i[1]], [0, 0]);
    return [a[0] / Math.max(1, r), a[1] / Math.max(1, r)];
  }
  return [t / (6 * n), e / (6 * n)];
}
function W(s, n, t) {
  const e = t[0] - n[0], r = t[1] - n[1], a = e * e + r * r;
  if (a < Y) return null;
  const l = e * (s[1] - n[1]) - r * (s[0] - n[0]);
  if (Math.abs(l) > 1e-4 * Math.sqrt(a)) return null;
  const i = ((s[0] - n[0]) * e + (s[1] - n[1]) * r) / a;
  return i > Y && i < 1 - Y ? i : null;
}
function pt(s, n, t = [], e = [], r = [], a = []) {
  const l = /* @__PURE__ */ new Map();
  for (const h of t)
    l.set([...h.rooms].sort().join("|"), h.kind);
  const i = [];
  for (const h of s)
    for (const c of h.polygon) i.push(c);
  const d = /* @__PURE__ */ new Map();
  for (const h of s) {
    const c = h.polygon.length;
    for (let M = 0; M < c; M++) {
      const u = h.polygon[M], L = h.polygon[(M + 1) % c], w = [0, 1];
      for (const H of i) {
        const T = W(H, u, L);
        T !== null && w.push(T);
      }
      w.sort((H, T) => H - T);
      for (let H = 0; H < w.length - 1; H++) {
        if (w[H + 1] - w[H] < Y) continue;
        const T = [u[0] + (L[0] - u[0]) * w[H], u[1] + (L[1] - u[1]) * w[H]], E = [
          u[0] + (L[0] - u[0]) * w[H + 1],
          u[1] + (L[1] - u[1]) * w[H + 1]
        ], Z = [st(T), st(E)].sort().join("|");
        let o = d.get(Z);
        o || (o = { a: T, b: E, rooms: [] }, d.set(Z, o)), o.rooms.push(h);
      }
    }
  }
  let p = [];
  for (const h of d.values()) {
    const c = h.rooms.map((H) => H.id).sort();
    let M = "wall";
    c.length === 2 && (M = l.get(c.join("|")) ?? "wall");
    const u = [(h.a[0] + h.b[0]) / 2, (h.a[1] + h.b[1]) / 2];
    for (const H of e)
      W(u, H.a, H.b) !== null && (M = H.kind);
    const L = h.rooms.map((H) => (H.level ?? 0) * n), w = h.rooms.length === 1 && !!h.rooms[0].outdoor;
    p.push({
      a: h.a,
      b: h.b,
      kind: w ? "rail" : M,
      zlo: Math.min(...L),
      zhiBase: Math.max(...L),
      rooms: c
    });
  }
  const g = [
    ...r,
    ...a.filter((h) => h.kind !== "window").map((h) => h.segment)
  ];
  for (const [h, c] of g) {
    const M = [];
    for (const u of p) {
      const L = W(h, u.a, u.b), w = W(c, u.a, u.b);
      if (L === null || w === null) {
        M.push(u);
        continue;
      }
      const H = Math.min(L, w), T = Math.max(L, w), E = (Z) => [
        u.a[0] + (u.b[0] - u.a[0]) * Z,
        u.a[1] + (u.b[1] - u.a[1]) * Z
      ];
      M.push({ ...u, b: E(H) }), M.push({ ...u, a: E(T) });
    }
    p = M;
  }
  return p;
}
function ht(s, n = {}, t = 388, e = 6) {
  const r = n.rotation ?? D.rotation, a = n.tilt ?? D.tilt, l = n.wall_height ?? D.wall_height, i = n.lower_offset ?? D.lower_offset;
  let d = 0, p = 0, g = 0;
  for (const S of s)
    for (const C of S.polygon)
      d += C[0], p += C[1], g++;
  const h = g > 0 ? d / g : 0, c = g > 0 ? p / g : 0, M = r * Math.PI / 180, u = a * Math.PI / 180, L = Math.cos(M), w = Math.sin(M), H = Math.cos(u), T = Math.sin(u), E = (S, C, _ = 0) => {
    const k = S - h, v = C - c, j = k * L - v * w, O = k * w + v * L;
    return [j, O * H - _ * T, O * T + _ * H];
  };
  let Z = 1 / 0, o = -1 / 0, V = 1 / 0, y = -1 / 0;
  for (const S of s) {
    const C = (S.level ?? 0) * i;
    for (const _ of S.polygon)
      for (const k of [C, C + l]) {
        const v = E(_[0], _[1], k);
        v[0] < Z && (Z = v[0]), v[0] > o && (o = v[0]), v[1] < V && (V = v[1]), v[1] > y && (y = v[1]);
      }
  }
  const x = Math.max(1, o - Z), b = Math.max(1, y - V), m = t / x;
  return {
    project: E,
    screen: (S, C, _ = 0) => {
      const k = E(S, C, _);
      return [(k[0] - Z) * m + e, (k[1] - V) * m + e, k[2]];
    },
    width: t + e * 2,
    height: b * m + e * 2 + 4,
    scale: m,
    tiltRad: u
  };
}
var ft = "M19,7H11V14H3V5H1V20H3V17H21V20H23V11A4,4 0 0,0 19,7M7,13A3,3 0 0,0 10,10A3,3 0 0,0 7,7A3,3 0 0,0 4,10A3,3 0 0,0 7,13Z", ut = "M5,11L6.5,6.5H17.5L19,11M17.5,16A1.5,1.5 0 0,1 16,14.5A1.5,1.5 0 0,1 17.5,13A1.5,1.5 0 0,1 19,14.5A1.5,1.5 0 0,1 17.5,16M6.5,16A1.5,1.5 0 0,1 5,14.5A1.5,1.5 0 0,1 6.5,13A1.5,1.5 0 0,1 8,14.5A1.5,1.5 0 0,1 6.5,16M18.92,6C18.72,5.42 18.16,5 17.5,5H6.5C5.84,5 5.28,5.42 5.08,6L3,12V20A1,1 0 0,0 4,21H5A1,1 0 0,0 6,20V19H18V20A1,1 0 0,0 19,21H20A1,1 0 0,0 21,20V12L18.92,6Z", gt = "M18.92 2C18.72 1.42 18.16 1 17.5 1H6.5C5.84 1 5.29 1.42 5.08 2L3 8V16C3 16.55 3.45 17 4 17H5C5.55 17 6 16.55 6 16V15H18V16C18 16.55 18.45 17 19 17H20C20.55 17 21 16.55 21 16V8L18.92 2M6.5 12C5.67 12 5 11.33 5 10.5S5.67 9 6.5 9 8 9.67 8 10.5 7.33 12 6.5 12M17.5 12C16.67 12 16 11.33 16 10.5S16.67 9 17.5 9 19 9.67 19 10.5 18.33 12 17.5 12M5 7L6.5 2.5H17.5L19 7H5M7 20H11V18L17 21H13V23L7 20Z", mt = "M18.33 7.78A1 1 0 0 0 16.66 8.89A2 2 0 1 1 13 10V7.82A3 3 0 1 0 11 7.82V10A2 2 0 1 1 7.34 8.89A1 1 0 1 0 5.67 7.78A4 4 0 0 0 11 13.46V20A2 2 0 0 0 9 22H15A2 2 0 0 0 13 20V13.46A4 4 0 0 0 18.33 7.78M12 4A1 1 0 1 1 11 5A1 1 0 0 1 12 4Z", vt = "M3 6H21C21.55 6 22 6.45 22 7C22 7.55 21.55 8 21 8V19H19V17H15V19H13V8H5V19H3V8C2.45 8 2 7.55 2 7C2 6.45 2.45 6 3 6M16 10.5V11H18V10.5C18 10.22 17.78 10 17.5 10H16.5C16.22 10 16 10.22 16 10.5M16 14.5V15H18V14.5C18 14.22 17.78 14 17.5 14H16.5C16.22 14 16 14.22 16 14.5Z", yt = "M8,3C6.89,3 6,3.89 6,5V21H18V5C18,3.89 17.11,3 16,3H8M8,5H16V19H8V5M13,11V13H15V11H13Z", bt = "M12,3C10.89,3 10,3.89 10,5H3V19H2V21H22V19H21V5C21,3.89 20.11,3 19,3H12M12,5H19V19H12V5M5,11H7V13H5V11Z", _t = "M3,13A9,9 0 0,0 12,22C12,17 7.97,13 3,13M12,5.5A2.5,2.5 0 0,1 14.5,8A2.5,2.5 0 0,1 12,10.5A2.5,2.5 0 0,1 9.5,8A2.5,2.5 0 0,1 12,5.5M5.6,10.25A2.5,2.5 0 0,0 8.1,12.75C8.63,12.75 9.12,12.58 9.5,12.31C9.5,12.37 9.5,12.43 9.5,12.5A2.5,2.5 0 0,0 12,15A2.5,2.5 0 0,0 14.5,12.5C14.5,12.43 14.5,12.37 14.5,12.31C14.88,12.58 15.37,12.75 15.9,12.75C17.28,12.75 18.4,11.63 18.4,10.25C18.4,9.25 17.81,8.4 16.97,8C17.81,7.6 18.4,6.74 18.4,5.75C18.4,4.37 17.28,3.25 15.9,3.25C15.37,3.25 14.88,3.41 14.5,3.69C14.5,3.63 14.5,3.56 14.5,3.5A2.5,2.5 0 0,0 12,1A2.5,2.5 0 0,0 9.5,3.5C9.5,3.56 9.5,3.63 9.5,3.69C9.12,3.41 8.63,3.25 8.1,3.25A2.5,2.5 0 0,0 5.6,5.75C5.6,6.74 6.19,7.6 7.03,8C6.19,8.4 5.6,9.25 5.6,10.25M12,22A9,9 0 0,0 21,13C16,13 12,17 12,22Z", Ht = "M19,20H17V11H7V20H5V9L12,5L19,9V20M8,12H16V14H8V12M8,15H16V17H8V15M16,18V20H8V18H16Z", Vt = "M19,20H17V11H7V20H5V9L12,5L19,9V20M8,12H16V14H8V12Z", wt = "M12 4A3.5 3.5 0 0 0 8.5 7.5H10.5A1.5 1.5 0 0 1 12 6A1.5 1.5 0 0 1 13.5 7.5A1.5 1.5 0 0 1 12 9C11.45 9 11 9.45 11 10V11.75L2.4 18.2A1 1 0 0 0 3 20H21A1 1 0 0 0 21.6 18.2L13 11.75V10.85A3.5 3.5 0 0 0 15.5 7.5A3.5 3.5 0 0 0 12 4M12 13.5L18 18H6Z", xt = "M11,18H13V16H11V18M12,2A10,10 0 0,0 2,12A10,10 0 0,0 12,22A10,10 0 0,0 22,12A10,10 0 0,0 12,2M12,20C7.59,20 4,16.41 4,12C4,7.59 7.59,4 12,4C16.41,4 20,7.59 20,12C20,16.41 16.41,20 12,20M12,6A4,4 0 0,0 8,10H10A2,2 0 0,1 12,8A2,2 0 0,1 14,10C14,12 11,11.75 11,15H13C13,12.75 16,12.5 16,10A4,4 0 0,0 12,6Z", Mt = "M12,3L2,12H5V20H19V12H22L12,3M10,8H14V18H12V10H10V8Z", At = "M12,2A7,7 0 0,0 5,9C5,11.38 6.19,13.47 8,14.74V17A1,1 0 0,0 9,18H15A1,1 0 0,0 16,17V14.74C17.81,13.47 19,11.38 19,9A7,7 0 0,0 12,2M9,21A1,1 0 0,0 10,22H14A1,1 0 0,0 15,21V20H9V21Z", Ct = "M11 15H6L13 1V9H18L11 23V15Z", $t = "M12,17A2,2 0 0,0 14,15C14,13.89 13.1,13 12,13A2,2 0 0,0 10,15A2,2 0 0,0 12,17M18,8A2,2 0 0,1 20,10V20A2,2 0 0,1 18,22H6A2,2 0 0,1 4,20V10C4,8.89 4.9,8 6,8H7V6A5,5 0 0,1 12,1A5,5 0 0,1 17,6V8H18M12,3A3,3 0 0,0 9,6V8H15V6A3,3 0 0,0 12,3Z", kt = "M18 1C15.24 1 13 3.24 13 6V8H4C2.9 8 2 8.89 2 10V20C2 21.11 2.9 22 4 22H16C17.11 22 18 21.11 18 20V10C18 8.9 17.11 8 16 8H15V6C15 4.34 16.34 3 18 3C19.66 3 21 4.34 21 6V8H23V6C23 3.24 20.76 1 18 1M10 13C11.1 13 12 13.89 12 15C12 16.11 11.11 17 10 17C8.9 17 8 16.11 8 15C8 13.9 8.9 13 10 13Z", Lt = "M10,0.2C9,0.2 8.2,1 8.2,2C8.2,3 9,3.8 10,3.8C11,3.8 11.8,3 11.8,2C11.8,1 11,0.2 10,0.2M15.67,1A7.33,7.33 0 0,0 23,8.33V7A6,6 0 0,1 17,1H15.67M18.33,1C18.33,3.58 20.42,5.67 23,5.67V4.33C21.16,4.33 19.67,2.84 19.67,1H18.33M21,1A2,2 0 0,0 23,3V1H21M7.92,4.03C7.75,4.03 7.58,4.06 7.42,4.11L2,5.8V11H3.8V7.33L5.91,6.67L2,22H3.8L6.67,13.89L9,17V22H10.8V15.59L8.31,11.05L9.04,8.18L10.12,10H15V8.2H11.38L9.38,4.87C9.08,4.37 8.54,4.03 7.92,4.03Z", St = "M11,13H13V16H16V11H18L12,6L6,11H8V16H11V13M12,1L21,5V11C21,16.55 17.16,21.74 12,23C6.84,21.74 3,16.55 3,11V5L12,1Z", Tt = "M21,14V15C21,16.91 19.93,18.57 18.35,19.41L19,22H17L16.5,20C16.33,20 16.17,20 16,20H8C7.83,20 7.67,20 7.5,20L7,22H5L5.65,19.41C4.07,18.57 3,16.91 3,15V14H2V12H20V5A1,1 0 0,0 19,4C18.5,4 18.12,4.34 18,4.79C18.63,5.33 19,6.13 19,7H13A3,3 0 0,1 16,4C16.06,4 16.11,4 16.17,4C16.58,2.84 17.69,2 19,2A3,3 0 0,1 22,5V14H21V14M19,14H5V15A3,3 0 0,0 8,18H16A3,3 0 0,0 19,15V14Z", Et = "M11,9H9V2H7V9H5V2H3V9C3,11.12 4.66,12.84 6.75,12.97V22H9.25V12.97C11.34,12.84 13,11.12 13,9V2H11V9M16,6V14H18.5V22H21V2C18.24,2 16,4.24 16,6Z", Rt = "M12.5 7C12.5 5.89 13.39 5 14.5 5H18C19.1 5 20 5.9 20 7V9.16C18.84 9.57 18 10.67 18 11.97V14H12.5V7M6 11.96V14H11.5V7C11.5 5.89 10.61 5 9.5 5H6C4.9 5 4 5.9 4 7V9.15C5.16 9.56 6 10.67 6 11.96M20.66 10.03C19.68 10.19 19 11.12 19 12.12V15H5V12C5 10.9 4.11 10 3 10S1 10.9 1 12V17C1 18.1 1.9 19 3 19V21H5V19H19V21H21V19C22.1 19 23 18.1 23 17V12C23 10.79 21.91 9.82 20.66 10.03Z", Zt = "M15,5V9H11V13H7V17H3V20H10V16H14V12H18V8H22V5H15Z", zt = "M6,14H8L11,17H9L6,14M4,4H5V3A1,1 0 0,1 6,2H10A1,1 0 0,1 11,3V4H13V3A1,1 0 0,1 14,2H18A1,1 0 0,1 19,3V4H20A2,2 0 0,1 22,6V19A2,2 0 0,1 20,21V22H17V21H7V22H4V21A2,2 0 0,1 2,19V6A2,2 0 0,1 4,4M18,7A1,1 0 0,1 19,8A1,1 0 0,1 18,9A1,1 0 0,1 17,8A1,1 0 0,1 18,7M14,7A1,1 0 0,1 15,8A1,1 0 0,1 14,9A1,1 0 0,1 13,8A1,1 0 0,1 14,7M20,6H4V10H20V6M4,19H20V12H4V19M6,7A1,1 0 0,1 7,8A1,1 0 0,1 6,9A1,1 0 0,1 5,8A1,1 0 0,1 6,7M13,14H15L18,17H16L13,14Z", jt = "M15 13V5A3 3 0 0 0 9 5V13A5 5 0 1 0 15 13M12 4A1 1 0 0 1 13 5V8H11V5A1 1 0 0 1 12 4Z", Bt = "M9,22H17V19.5C19.41,17.87 21,15.12 21,12V4A2,2 0 0,0 19,2H15C13.89,2 13,2.9 13,4V12H3C3,15.09 5,18 9,19.5V22M5.29,14H18.71C18.14,15.91 16.77,17.5 15,18.33V20H11V18.33C9,18 5.86,15.91 5.29,14M15,4H19V12H15V4M16,5V8H18V5H16Z", Dt = "M14.83,11.17C16.39,12.73 16.39,15.27 14.83,16.83C13.27,18.39 10.73,18.39 9.17,16.83L14.83,11.17M6,2H18A2,2 0 0,1 20,4V20A2,2 0 0,1 18,22H6A2,2 0 0,1 4,20V4A2,2 0 0,1 6,2M7,4A1,1 0 0,0 6,5A1,1 0 0,0 7,6A1,1 0 0,0 8,5A1,1 0 0,0 7,4M10,4A1,1 0 0,0 9,5A1,1 0 0,0 10,6A1,1 0 0,0 11,5A1,1 0 0,0 10,4M12,8A6,6 0 0,0 6,14A6,6 0 0,0 12,20A6,6 0 0,0 18,14A6,6 0 0,0 12,8Z", It = "M21 20V2H3V20H1V23H23V20M19 4V11H17V4M5 4H7V11H5M5 20V13H7V20M9 20V4H15V20M17 20V13H19V20Z";
const rt = {
  "mdi:bed": ft,
  "mdi:car": ut,
  "mdi:car-electric": gt,
  "mdi:coat-rack": mt,
  "mdi:desk": vt,
  "mdi:door": yt,
  "mdi:door-open": bt,
  "mdi:flower": _t,
  "mdi:garage": Ht,
  "mdi:garage-open": Vt,
  "mdi:hanger": wt,
  "mdi:help-circle-outline": xt,
  "mdi:home-floor-1": Mt,
  "mdi:lightbulb": At,
  "mdi:lightning-bolt": Ct,
  "mdi:lock": $t,
  "mdi:lock-open-variant": kt,
  "mdi:motion-sensor": Lt,
  "mdi:shield-home": St,
  "mdi:shower": Tt,
  "mdi:silverware-fork-knife": Et,
  "mdi:sofa": Rt,
  "mdi:stairs": Zt,
  "mdi:stove": zt,
  "mdi:thermometer": jt,
  "mdi:toilet": Bt,
  "mdi:washing-machine": Dt,
  "mdi:window-open-variant": It
};
function at(s) {
  if (!s) return;
  const n = s.trim();
  if (n in rt) return rt[n];
  if (/^[Mm]\s*-?\d/.test(n)) return n;
}
class Pt {
  constructor(n, t = {}) {
    $(this, "holdMs");
    $(this, "moveThresholdPx");
    $(this, "callbacks");
    $(this, "timer", null);
    $(this, "activeRoom", null);
    $(this, "startX", 0);
    $(this, "startY", 0);
    $(this, "didHold", !1);
    this.callbacks = n, this.holdMs = t.holdMs ?? 500, this.moveThresholdPx = t.moveThresholdPx ?? 10;
  }
  pointerDown(n, t, e) {
    var r, a;
    this.cancel(), this.activeRoom = n, this.startX = t, this.startY = e, this.didHold = !1, (a = (r = this.callbacks).onPressChange) == null || a.call(r, n, !0), this.timer = setTimeout(() => {
      var i, d;
      if (this.timer = null, !this.activeRoom) return;
      const l = this.activeRoom;
      this.didHold = !0, (d = (i = this.callbacks).onPressChange) == null || d.call(i, l, !1), this.callbacks.onHold(l);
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
function Ft(s = []) {
  return s.filter((n) => n.startsWith("light.") || n.startsWith("switch."));
}
const Q = /* @__PURE__ */ new Set(["unknown", "unavailable", ""]);
function Ot(s, n) {
  const t = s.lights ?? [];
  let e = 0, r = -1, a;
  for (const p of t) {
    const g = n[p];
    if (!g || g.state !== "on") continue;
    e++;
    const h = p.startsWith("switch.") ? 255 : typeof g.attributes.brightness == "number" ? g.attributes.brightness : 255;
    h > r && (r = h, a = g);
  }
  if (e === 0 || !a)
    return { on: !1, count: 0, level: 0, rgb: null };
  const l = a.attributes.rgb_color, i = a.attributes.color_mode, d = Array.isArray(l) && l.length === 3 && l.every((p) => typeof p == "number") && i !== "brightness" ? [l[0], l[1], l[2]] : null;
  return {
    on: !0,
    count: e,
    level: Math.max(0.12, Math.min(1, r / 255)),
    rgb: d
  };
}
function qt(s, n) {
  var r;
  const t = s.occupancy ?? [];
  if (t.length === 0) return "none";
  let e = !1;
  for (const a of t) {
    const l = ((r = n[a]) == null ? void 0 : r.state) ?? "unknown";
    if (l === "on") return "occupied";
    l === "off" && (e = !0);
  }
  return e ? "clear" : "nodata";
}
function Nt(s, n) {
  if (!s.temperature) return { kind: "none" };
  const t = n[s.temperature];
  if (!t || Q.has(t.state)) return { kind: "nodata" };
  const e = Number.parseFloat(t.state);
  if (Number.isNaN(e)) return { kind: "nodata" };
  const r = typeof t.attributes.unit_of_measurement == "string" ? t.attributes.unit_of_measurement : "°";
  return { kind: "ok", value: e, unit: r };
}
function Gt(s, n) {
  const t = n[s.entity];
  if (!t || Q.has(t.state)) return "nodata";
  const e = t.state.toLowerCase();
  return e === "on" || e === "open" || e === "opening" ? "open" : "closed";
}
function Yt(s, n) {
  const t = n[s.present_entity], e = s.present_state ?? "home";
  if (!!!(t && t.state === e)) return { present: !1, charging: !1 };
  let a = !1;
  if (s.charging_entity) {
    const l = n[s.charging_entity];
    if (l && !Q.has(l.state)) {
      const i = l.state.toLowerCase();
      a = i === "on" || i === "charging";
    }
  }
  return { present: !0, charging: a };
}
function Wt(s, n = [62, 77]) {
  const [t, e] = n, r = Math.max(1, e - t), a = Math.max(0, Math.min(1, (s - t) / r)), l = [
    [0, [70, 130, 255]],
    [0.33, [90, 190, 230]],
    [0.53, [110, 200, 120]],
    [0.73, [250, 190, 70]],
    [1, [240, 100, 60]]
  ];
  for (let i = 1; i < l.length; i++) {
    const [d, p] = l[i - 1], [g, h] = l[i];
    if (a <= g) {
      const c = (a - d) / (g - d);
      return [
        Math.round(p[0] + (h[0] - p[0]) * c),
        Math.round(p[1] + (h[1] - p[1]) * c),
        Math.round(p[2] + (h[2] - p[2]) * c)
      ];
    }
  }
  return l[l.length - 1][1];
}
function Xt(s) {
  const n = /* @__PURE__ */ new Set();
  for (const t of s.rooms) {
    for (const e of t.lights ?? []) n.add(e);
    for (const e of t.occupancy ?? []) n.add(e);
    t.temperature && n.add(t.temperature);
  }
  for (const t of s.openings ?? []) n.add(t.entity);
  for (const t of s.vehicles ?? [])
    n.add(t.present_entity), t.charging_entity && n.add(t.charging_entity);
  return [...n];
}
function f(s) {
  return s.toFixed(1);
}
function z(s) {
  return s.map((n) => `${f(n[0])},${f(n[1])}`).join(" ");
}
function F(s) {
  return s.replaceAll("&", "&amp;").replaceAll("<", "&lt;").replaceAll(">", "&gt;").replaceAll('"', "&quot;");
}
function K(s, n, t, e, r) {
  const a = at(s);
  if (!a) return "";
  const l = e / 24;
  return `<path fill="${r}" transform="translate(${f(n - e / 2)},${f(t - e / 2)}) scale(${l.toFixed(4)})" d="${a}"/>`;
}
function Ut(s) {
  const { config: n, states: t, layer: e, projector: r, walls: a, darkMode: l, uid: i } = s, d = { ...D, ...n.view }, p = d.wall_height, g = d.lower_offset, h = n.temp_range ?? [62, 77], c = r.screen;
  let M = `<pattern id="hatch-${i}" width="6" height="6" patternUnits="userSpaceOnUse" patternTransform="rotate(45)"><rect width="6" height="6" fill="transparent"/><line x1="0" y1="0" x2="0" y2="6" stroke="var(--fp-nodata)" stroke-width="1.6" opacity="0.55"/></pattern>`, u = "", L = "", w = "";
  const H = [...n.rooms].sort((o, V) => (o.level ?? 0) - (V.level ?? 0));
  for (const o of H) {
    const V = (o.level ?? 0) * g, y = o.polygon.map((R) => c(R[0], R[1], V)), x = o.outdoor ? "var(--fp-floor-out)" : o.utility ? "var(--fp-floor-util)" : o.level ? "var(--fp-floor-lower)" : "var(--fp-floor)", b = Ot(o, t), m = qt(o, t), A = Nt(o, t), S = dt(o.polygon), C = c(S[0], S[1], V);
    let _ = "";
    if (o.stairs && o.polygon.length === 4) {
      const R = o.polygon.map((I) => I[1]), B = o.polygon.map((I) => I[0]), P = Math.min(...R), N = Math.max(...R), q = Math.min(...B), G = Math.max(...B), X = [
        c(q, P, V),
        c(G, P, V),
        c(G, N, V - g),
        c(q, N, V - g)
      ];
      _ += `<polygon class="floor" points="${z(X)}" fill="${x}" stroke="var(--fp-line)" stroke-width="1"/>`;
      const U = 9;
      for (let I = 0; I <= U; I++) {
        const et = P + (N - P) * I / U, ot = V - g * I / U, nt = c(q, et, ot), it = c(G, et, ot);
        _ += `<line x1="${f(nt[0])}" y1="${f(nt[1])}" x2="${f(it[0])}" y2="${f(it[1])}" stroke="var(--fp-wall-dark)" stroke-width="1.2"/>`;
      }
    } else
      _ += `<polygon class="floor" points="${z(y)}" fill="${x}" stroke="var(--fp-line)" stroke-width="1"/>`;
    if (e === "lights" && b.on) {
      const R = b.rgb ? b.rgb.join(",") : "255,196,100", B = `g-${i}-${F(o.id)}`;
      M += `<radialGradient id="${B}" cx="50%" cy="50%" r="70%"><stop offset="0" stop-color="rgb(${R})" stop-opacity="${(0.35 + 0.6 * b.level).toFixed(2)}"/><stop offset="1" stop-color="rgb(${R})" stop-opacity="${(0.12 + 0.28 * b.level).toFixed(2)}"/></radialGradient>`, _ += `<polygon points="${z(y)}" fill="url(#${B})"/>`;
    }
    if (e === "temp")
      if (A.kind === "ok") {
        const R = Wt(A.value, h).join(",");
        _ += `<polygon points="${z(y)}" fill="rgb(${R})" fill-opacity="${l ? "0.45" : "0.38"}"/>`;
      } else A.kind === "nodata" && (_ += `<polygon points="${z(y)}" fill="url(#hatch-${i})"/>`);
    if (e === "security" && (_ += `<polygon points="${z(y)}" fill="var(--fp-card)" fill-opacity="0.35"/>`), e !== "temp")
      if (m === "occupied") {
        const R = o.polygon.map((X) => X[0]), B = Math.max(...R) - Math.min(...R), P = Math.min(26, Math.max(10, B * r.scale * 0.32)), N = P * Math.cos(r.tiltRad) + 3, q = `o-${i}-${F(o.id)}`;
        M += `<radialGradient id="${q}"><stop offset="0" stop-color="var(--fp-accent)" stop-opacity="0.55"/><stop offset="1" stop-color="var(--fp-accent)" stop-opacity="0"/></radialGradient>`;
        const G = o.small ? C[1] : C[1] + 12;
        _ += `<ellipse class="pulse" cx="${f(C[0])}" cy="${f(G)}" rx="${f(P)}" ry="${f(N)}" fill="url(#${q})"/>`;
      } else m === "nodata" && (_ += `<polygon points="${z(y)}" fill="url(#hatch-${i})"/>`);
    const k = !o.utility, v = o.label_at ? c(o.label_at[0], o.label_at[1], V) : C, j = [o.name];
    (o.lights ?? []).length > 0 && j.push(b.on ? `lights on ${Math.round(b.level * 100)}%` : "lights off"), m === "occupied" ? j.push("occupied") : m === "clear" ? j.push("empty") : m === "nodata" && j.push("occupancy no data"), A.kind === "ok" ? j.push(`${Math.round(A.value)} degrees`) : A.kind === "nodata" && j.push("temperature no data");
    const O = k && o.small ? `<circle class="hit" cx="${f(v[0])}" cy="${f(v[1])}" r="23"/>` : "", tt = k ? `<g class="room" tabindex="0" role="button" aria-label="${F(j.join(", "))}" data-room="${F(o.id)}">${_}${O}</g>` : `<g aria-hidden="true">${_}</g>`;
    if ((o.level ?? 0) < 0 ? u += tt : L += tt, !o.no_label && !o.utility) {
      const R = e === "lights" && b.on;
      if (o.small || o.stairs)
        if (o.icon) {
          const B = v[1] - (e === "temp" && A.kind !== "none" ? 6 : 0);
          w += K(o.icon, v[0], B, 18, R ? "#d98c00" : "var(--fp-muted)");
        } else o.label && (w += `<text class="lbl sm" x="${f(v[0])}" y="${f(v[1] + 4)}" text-anchor="middle">${F(o.label)}</text>`);
      else
        w += `<text class="lbl" x="${f(v[0])}" y="${f(v[1] - 2)}" text-anchor="middle">${F(o.label ?? o.name)}</text>`;
      if (e === "temp" && A.kind !== "none") {
        const B = A.kind === "ok" ? `${Math.round(A.value)}°` : "no data";
        w += `<text class="lbl temp" x="${f(v[0])}" y="${f(v[1] + (o.small ? 16 : 12))}" text-anchor="middle">${B}</text>`;
      } else e === "lights" && !o.small && b.on && b.count > 0 && (w += `<text class="lbl temp" x="${f(v[0])}" y="${f(v[1] + 11)}" text-anchor="middle">${Math.round(b.level * 100)}%</text>`);
      m === "nodata" && e !== "temp" && (w += K(
        "mdi:help-circle-outline",
        v[0] + (o.small ? 13 : 30),
        v[1] - (o.small ? 10 : 6),
        13,
        "var(--fp-nodata)"
      ));
    }
  }
  let T = "";
  for (const o of n.vehicles ?? []) {
    const V = Yt(o, t);
    if (!V.present) continue;
    const y = (o.level ?? -1) * g, x = o.width ?? 64, b = o.length ?? 150, [m, A] = o.at, S = [
      c(m - x / 2, A - b / 2, y + 2),
      c(m + x / 2, A - b / 2, y + 2),
      c(m + x / 2, A + b / 2, y + 2),
      c(m - x / 2, A + b / 2, y + 2)
    ], C = [
      c(m - x / 2 + 8, A - b / 2 + 38, y + 2),
      c(m + x / 2 - 8, A - b / 2 + 38, y + 2),
      c(m + x / 2 - 6, A - b / 2 + 62, y + 2),
      c(m - x / 2 + 6, A - b / 2 + 62, y + 2)
    ], _ = c(m, A + 20, y);
    T += `<g class="labels" aria-hidden="true"><polygon points="${z(S)}" fill="${l ? "#59606d" : "#8d95a3"}" stroke="var(--fp-cap)" stroke-width="1" stroke-linejoin="round"/><polygon points="${z(C)}" fill="${l ? "#2a3039" : "#c7d2e2"}"/><text class="lbl sm" x="${f(_[0])}" y="${f(_[1])}" text-anchor="middle" style="fill:#fff;stroke:none">${F(o.name)}</text>` + (V.charging ? K("mdi:lightning-bolt", _[0], _[1] + 12, 14, "#ffd43b") : "") + "</g>";
  }
  const E = [], Z = [-0.6, -0.8];
  for (const o of a) {
    if (o.kind === "open") {
      const k = c(o.a[0], o.a[1], o.zlo), v = c(o.b[0], o.b[1], o.zlo);
      E.push({
        depth: (k[2] + v[2]) / 2 - 999,
        svg: `<line class="wall" x1="${f(k[0])}" y1="${f(k[1])}" x2="${f(v[0])}" y2="${f(v[1])}" stroke="var(--fp-line)" stroke-width="1" stroke-dasharray="3 3"/>`
      });
      continue;
    }
    const V = o.kind === "low" ? p * 0.4 : o.kind === "rail" ? p * 0.35 : p, y = o.zhiBase + V, x = [
      c(o.a[0], o.a[1], o.zlo),
      c(o.b[0], o.b[1], o.zlo),
      c(o.b[0], o.b[1], y),
      c(o.a[0], o.a[1], y)
    ], b = o.b[0] - o.a[0], m = o.b[1] - o.a[1], A = Math.hypot(b, m) || 1, C = Math.abs((-m * Z[0] + b * Z[1]) / A) > 0.6 ? "var(--fp-wall)" : "var(--fp-wall-dark)", _ = (x[0][2] + x[1][2] + x[2][2] + x[3][2]) / 4;
    E.push({
      depth: _,
      svg: `<g class="wall"><polygon points="${z(x)}" fill="${C}" fill-opacity="${o.kind === "rail" ? "0.55" : "0.82"}"/><line x1="${f(x[3][0])}" y1="${f(x[3][1])}" x2="${f(x[2][0])}" y2="${f(x[2][1])}" stroke="var(--fp-cap)" stroke-width="${o.kind === "rail" ? "1.2" : "2"}" stroke-linecap="round"/></g>`
    });
  }
  for (const o of n.openings ?? []) {
    const V = (o.level ?? 0) * g, y = Gt(o, t), x = o.kind === "window" ? V + p * 0.35 : V, b = o.kind === "window" ? V + p * 0.85 : V + p * (o.kind === "garage" ? 0.8 : 0.9), m = [
      c(o.segment[0][0], o.segment[0][1], x),
      c(o.segment[1][0], o.segment[1][1], x),
      c(o.segment[1][0], o.segment[1][1], b),
      c(o.segment[0][0], o.segment[0][1], b)
    ], A = (m[0][2] + m[2][2]) / 2 + 0.5, S = e === "security" || y === "open", C = y === "open" ? "var(--fp-warn)" : y === "nodata" ? "var(--fp-nodata)" : "var(--fp-ok)", _ = y === "open" ? "0.9" : S ? "0.7" : "0.35";
    let k = "";
    if (y === "open" && o.kind !== "window" ? k += `<polygon points="${z(m)}" fill="${C}" fill-opacity="0.18" stroke="${C}" stroke-width="2"/>` : k += `<polygon points="${z(m)}" fill="${C}" fill-opacity="${_}"/>`, S) {
      const v = (m[2][0] + m[3][0]) / 2, j = (m[2][1] + m[3][1]) / 2 - 8, O = y === "open" ? "Open" : y === "nodata" ? "?" : "✓";
      k += `<text class="lbl sm" x="${f(v)}" y="${f(j)}" text-anchor="middle" style="fill:${C}">${O}</text>`;
    }
    E.push({ depth: A, svg: `<g class="wall" aria-hidden="true">${k}</g>` });
  }
  return E.sort((o, V) => o.depth - V.depth), `<svg class="plan" viewBox="0 0 ${f(r.width)} ${f(r.height)}" role="group" aria-label="Floor plan, ${e} layer"><defs>${M}</defs>` + u + T + L + E.map((o) => o.svg).join("") + `<g class="labels">${w}</g></svg>`;
}
let Kt = 0;
function J(s) {
  return `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="${at(s) ?? ""}"/></svg>`;
}
const Jt = {
  lights: '<span><i style="background:rgb(255,196,100)"></i>Light on</span><span><i style="background:var(--fp-accent);opacity:0.65"></i>Occupied</span><span><i style="background:repeating-linear-gradient(45deg,var(--fp-nodata) 0 2px,transparent 2px 5px)"></i>No data</span>',
  temp: '<span><i style="background:rgb(70,130,255)"></i>Cool</span><span><i style="background:rgb(110,200,120)"></i>Mid</span><span><i style="background:rgb(240,100,60)"></i>Warm</span><span><i style="background:repeating-linear-gradient(45deg,var(--fp-nodata) 0 2px,transparent 2px 5px)"></i>No data</span>',
  security: '<span><i style="background:var(--fp-ok)"></i>Closed</span><span><i style="background:var(--fp-warn)"></i>Open</span><span><i style="background:var(--fp-nodata)"></i>No data</span>'
};
class Qt extends HTMLElement {
  constructor() {
    super();
    $(this, "_root");
    $(this, "_config");
    $(this, "_hass");
    $(this, "_walls", []);
    $(this, "_projector");
    $(this, "_entities", []);
    $(this, "_lastSig", "");
    $(this, "_layer", "lights");
    $(this, "_uid");
    $(this, "_tapHold");
    $(this, "_shellBuilt", !1);
    $(this, "_toastTimer", null);
    this._uid = `fp${++Kt}`, this._root = this.attachShadow({ mode: "open" }), this._tapHold = new Pt({
      onTap: (t) => this._handleTap(t),
      onHold: (t) => this._handleHold(t),
      onPressChange: (t, e) => {
        const r = this._root.querySelector(`[data-room="${CSS.escape(t)}"]`);
        r == null || r.classList.toggle("pressing", e);
      }
    });
  }
  static getConfigElement() {
    return document.createElement("floorplan-3d-card-editor");
  }
  static getStubConfig() {
    return {
      type: "custom:floorplan-3d-card",
      view: { ...D },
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
    const e = { ...D, ...t.view };
    this._walls = pt(
      t.rooms,
      e.lower_offset,
      t.edges ?? [],
      t.segment_overrides ?? [],
      t.doorways ?? [],
      t.openings ?? []
    ), this._projector = ht(t.rooms, e), this._entities = Xt(t), this._layer = t.default_layer ?? "lights", this._lastSig = "", this._shellBuilt = !1, this._render();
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
    return { rows: 6, columns: 12, min_rows: 4, min_columns: 6 };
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
    for (const r of this._entities) {
      const a = t.states[r];
      if (!a)
        e.push(`${r}:-`);
      else {
        const l = a.attributes.brightness ?? "", i = Array.isArray(a.attributes.rgb_color) ? a.attributes.rgb_color.join(",") : "";
        e.push(`${r}:${a.state}:${l}:${i}`);
      }
    }
    return e.join("|");
  }
  _render() {
    this._config && (this._shellBuilt || (this._buildShell(), this._shellBuilt = !0), this._renderPlan());
  }
  _buildShell() {
    var a, l;
    const t = (a = this._config) == null ? void 0 : a.title, e = ((l = this._config) == null ? void 0 : l.show_legend) !== !1;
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
          <button type="button" data-layer="lights" aria-pressed="true">${J("mdi:lightbulb")}Lights</button>
          <button type="button" data-layer="temp" aria-pressed="false">${J("mdi:thermometer")}Temp</button>
          <button type="button" data-layer="security" aria-pressed="false">${J("mdi:shield-home")}Security</button>
        </div>
        <div class="plan-host"></div>
        ${e ? '<div class="legend"></div>' : ""}
        <div class="toast" role="status" aria-live="polite"></div>
      </ha-card>
    `, this._root.querySelectorAll(".seg button").forEach((i) => {
      i.addEventListener("click", () => {
        const d = i.dataset.layer;
        !d || d === this._layer || (this._layer = d, this._lastSig = "", this._renderPlan());
      });
    });
    const r = this._root.querySelector(".plan-host");
    r && (r.addEventListener("pointerdown", (i) => {
      var p;
      if (i.button !== 0 && i.pointerType === "mouse") return;
      const d = (p = i.target) == null ? void 0 : p.closest(".room");
      d != null && d.dataset.room && this._tapHold.pointerDown(d.dataset.room, i.clientX, i.clientY);
    }), r.addEventListener("pointermove", (i) => {
      this._tapHold.pointerMove(i.clientX, i.clientY);
    }), r.addEventListener("pointerup", () => {
      this._tapHold.pointerUp();
    }), r.addEventListener("pointercancel", () => {
      this._tapHold.cancel();
    }), r.addEventListener("contextmenu", (i) => {
      var d;
      (d = i.target) != null && d.closest(".room") && i.preventDefault();
    }), r.addEventListener("keydown", (i) => {
      var p;
      const d = (p = i.target) == null ? void 0 : p.closest(".room");
      d != null && d.dataset.room && (i.key === "Enter" || i.key === " " ? (i.preventDefault(), this._handleTap(d.dataset.room)) : (i.key === "l" || i.key === "L") && (i.preventDefault(), this._handleHold(d.dataset.room)));
    }));
  }
  _renderPlan() {
    var a;
    if (!this._config || !this._projector) return;
    const t = this._isDark();
    this.toggleAttribute("data-dark", t), this._root.querySelectorAll(".seg button").forEach((l) => {
      l.setAttribute("aria-pressed", String(l.dataset.layer === this._layer));
    });
    const e = this._root.querySelector(".plan-host");
    e && (e.innerHTML = Ut({
      config: this._config,
      states: ((a = this._hass) == null ? void 0 : a.states) ?? {},
      layer: this._layer,
      projector: this._projector,
      walls: this._walls,
      darkMode: t,
      uid: this._uid
    }));
    const r = this._root.querySelector(".legend");
    r && (r.innerHTML = Jt[this._layer]);
  }
  _findRoom(t) {
    var e;
    return (e = this._config) == null ? void 0 : e.rooms.find((r) => r.id === t);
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
    const e = Ft(t.lights);
    if (e.length === 0) {
      this._showToast(`${t.name}: no lights`);
      return;
    }
    const r = e.some((l) => {
      var i, d;
      return ((d = (i = this._hass) == null ? void 0 : i.states[l]) == null ? void 0 : d.state) === "on";
    }), a = r ? "turn_off" : "turn_on";
    this._hass.callService("homeassistant", a, { entity_id: e }), typeof navigator < "u" && typeof navigator.vibrate == "function" && navigator.vibrate(30), this._showToast(`${t.name} lights ${r ? "off" : "on"}`);
  }
  _executeAction(t, e) {
    var r;
    switch (t.action) {
      case "none":
        return;
      case "navigate":
        t.navigation_path && this._navigate(t.navigation_path);
        return;
      case "more-info": {
        const a = t.entity ?? ((r = e.lights) == null ? void 0 : r[0]) ?? e.temperature;
        if (!a) return;
        this.dispatchEvent(
          new CustomEvent("hass-more-info", {
            detail: { entityId: a },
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
        const a = t.perform_action ?? t.service;
        if (!a || !a.includes(".")) return;
        const [l, i] = a.split(".", 2);
        this._hass.callService(
          l,
          i,
          t.data ?? t.service_data,
          t.target
        );
        return;
      }
    }
  }
  _navigate(t) {
    if (t.startsWith("#")) {
      window.history.pushState(null, "", t), window.dispatchEvent(new Event("location-changed")), window.dispatchEvent(new HashChangeEvent("hashchange"));
      return;
    }
    window.history.pushState(null, "", t), window.dispatchEvent(new Event("location-changed"));
  }
  _showToast(t) {
    const e = this._root.querySelector(".toast");
    e && (e.textContent = t, e.classList.add("show"), this._toastTimer !== null && clearTimeout(this._toastTimer), this._toastTimer = setTimeout(() => {
      e.classList.remove("show"), this._toastTimer = null;
    }, 1400));
  }
}
class te extends HTMLElement {
  constructor() {
    super();
    $(this, "_config");
    $(this, "_root");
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
        ...D,
        ...this._config.view,
        [t]: e
      }
    });
  }
  _render() {
    if (!this._config) return;
    const t = { ...D, ...this._config.view }, e = this._config.default_layer ?? "lights", r = this._config.show_legend !== !1;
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
          <input id="rot" type="range" min="-45" max="45" step="1" value="${t.rotation}" />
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
          <input id="legend" type="checkbox" ${r ? "checked" : ""} />
        </div>
        <p class="hint">Edit rooms, openings, and vehicles in the YAML code editor.</p>
      </div>
    `;
    const a = (p, g, h, c) => {
      const M = this._root.getElementById(p), u = this._root.getElementById(g);
      !M || !u || M.addEventListener("input", () => {
        u.textContent = `${M.value}${c}`, this._updateView(h, Number(M.value));
      });
    };
    a("rot", "rot-out", "rotation", "°"), a("tilt", "tilt-out", "tilt", "°"), a("wall", "wall-out", "wall_height", ""), a("lower", "lower-out", "lower_offset", "");
    const l = this._root.getElementById("title");
    l == null || l.addEventListener("change", () => {
      if (!this._config) return;
      const p = l.value.trim(), g = { ...this._config };
      p ? g.title = p : delete g.title, this._emit(g);
    });
    const i = this._root.getElementById("layer");
    i == null || i.addEventListener("change", () => {
      this._config && this._emit({ ...this._config, default_layer: i.value });
    });
    const d = this._root.getElementById("legend");
    d == null || d.addEventListener("change", () => {
      this._config && this._emit({ ...this._config, show_legend: d.checked });
    });
  }
}
customElements.get("floorplan-3d-card") || customElements.define("floorplan-3d-card", Qt);
customElements.get("floorplan-3d-card-editor") || customElements.define("floorplan-3d-card-editor", te);
window.customCards = window.customCards ?? [];
window.customCards.some((s) => s.type === "floorplan-3d-card") || window.customCards.push({
  type: "floorplan-3d-card",
  name: "Floorplan 3D Card",
  description: "Raised-wall SVG floor plan with lights, occupancy, temperature, and openings.",
  preview: !0
});
export {
  Qt as Floorplan3DCard,
  te as Floorplan3DCardEditor
};
