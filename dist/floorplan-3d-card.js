var dt = Object.defineProperty;
var pt = (i, o, t) => o in i ? dt(i, o, { enumerable: !0, configurable: !0, writable: !0, value: t }) : i[o] = t;
var S = (i, o, t) => pt(i, typeof o != "symbol" ? o + "" : o, t);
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
  const a = i.length;
  for (let l = 0; l < a; l++) {
    const [c, r] = i[l], [h, u] = i[(l + 1) % a], g = c * u - h * r;
    o += g, t += (c + h) * g, e += (r + u) * g;
  }
  if (o /= 2, Math.abs(o) < J) {
    const l = i.reduce((c, r) => [c[0] + r[0], c[1] + r[1]], [0, 0]);
    return [l[0] / Math.max(1, a), l[1] / Math.max(1, a)];
  }
  return [t / (6 * o), e / (6 * o)];
}
function et(i, o, t) {
  const e = t[0] - o[0], a = t[1] - o[1], l = e * e + a * a;
  if (l < J) return null;
  const c = e * (i[1] - o[1]) - a * (i[0] - o[0]);
  if (Math.abs(c) > 1e-4 * Math.sqrt(l)) return null;
  const r = ((i[0] - o[0]) * e + (i[1] - o[1]) * a) / l;
  return r > J && r < 1 - J ? r : null;
}
function ht(i, o, t = [], e = [], a = [], l = [], c = []) {
  const r = /* @__PURE__ */ new Map();
  for (const p of t)
    r.set([...p.rooms].sort().join("|"), p.kind);
  const h = [];
  for (const p of i)
    for (const b of p.polygon) h.push(b);
  const u = /* @__PURE__ */ new Map();
  for (const p of i) {
    const b = p.polygon.length;
    for (let s = 0; s < b; s++) {
      const m = p.polygon[s], H = p.polygon[(s + 1) % b], $ = [0, 1];
      for (const v of h) {
        const f = et(v, m, H);
        f !== null && $.push(f);
      }
      $.sort((v, f) => v - f);
      for (let v = 0; v < $.length - 1; v++) {
        if ($[v + 1] - $[v] < J) continue;
        const f = [m[0] + (H[0] - m[0]) * $[v], m[1] + (H[1] - m[1]) * $[v]], w = [
          m[0] + (H[0] - m[0]) * $[v + 1],
          m[1] + (H[1] - m[1]) * $[v + 1]
        ], n = [at(f), at(w)].sort().join("|");
        let y = u.get(n);
        y || (y = { a: f, b: w, rooms: [] }, u.set(n, y)), y.rooms.push(p);
      }
    }
  }
  let g = [];
  for (const p of u.values()) {
    const b = p.rooms.map((v) => v.id).sort();
    let s = "wall";
    b.length === 2 && (s = r.get(b.join("|")) ?? "wall");
    const m = [(p.a[0] + p.b[0]) / 2, (p.a[1] + p.b[1]) / 2];
    for (const v of e)
      et(m, v.a, v.b) !== null && (s = v.kind);
    const H = p.rooms.map((v) => (v.level ?? 0) * o), $ = p.rooms.length === 1 && !!p.rooms[0].outdoor;
    g.push({
      a: p.a,
      b: p.b,
      kind: $ ? "rail" : s,
      zlo: Math.min(...H),
      zhiBase: Math.max(...H),
      rooms: b
    });
  }
  const E = [
    ...a,
    ...c.map((p) => p.segment),
    ...l.filter((p) => p.kind !== "window").map((p) => p.segment)
  ];
  for (const [p, b] of E) {
    const s = [];
    for (const m of g) {
      const H = et(p, m.a, m.b), $ = et(b, m.a, m.b);
      if (H === null || $ === null) {
        s.push(m);
        continue;
      }
      const v = Math.min(H, $), f = Math.max(H, $), w = (n) => [
        m.a[0] + (m.b[0] - m.a[0]) * n,
        m.a[1] + (m.b[1] - m.a[1]) * n
      ];
      s.push({ ...m, b: w(v) }), s.push({ ...m, a: w(f) });
    }
    g = s;
  }
  return g;
}
function ut(i, o = {}, t = 388, e = 6) {
  const a = o.rotation ?? G.rotation, l = o.tilt ?? G.tilt, c = o.wall_height ?? G.wall_height, r = o.lower_offset ?? G.lower_offset;
  let h = 0, u = 0, g = 0;
  for (const Z of i)
    for (const T of Z.polygon)
      h += T[0], u += T[1], g++;
  const E = g > 0 ? h / g : 0, p = g > 0 ? u / g : 0, b = a * Math.PI / 180, s = l * Math.PI / 180, m = Math.cos(b), H = Math.sin(b), $ = Math.cos(s), v = Math.sin(s), f = (Z, T, k = 0) => {
    const R = Z - E, _ = T - p, D = R * m - _ * H, W = R * H + _ * m;
    return [D, W * $ - k * v, W * v + k * $];
  };
  let w = 1 / 0, n = -1 / 0, y = 1 / 0, x = -1 / 0;
  for (const Z of i) {
    const T = (Z.level ?? 0) * r;
    for (const k of Z.polygon)
      for (const R of [T, T + c]) {
        const _ = f(k[0], k[1], R);
        _[0] < w && (w = _[0]), _[0] > n && (n = _[0]), _[1] < y && (y = _[1]), _[1] > x && (x = _[1]);
      }
  }
  const A = Math.max(1, n - w), L = Math.max(1, x - y), V = t / A;
  return {
    project: f,
    screen: (Z, T, k = 0) => {
      const R = f(Z, T, k);
      return [(R[0] - w) * V + e, (R[1] - y) * V + e, R[2]];
    },
    width: t + e * 2,
    height: L * V + e * 2 + 4,
    scale: V,
    tiltRad: s
  };
}
var gt = "M19,7H11V14H3V5H1V20H3V17H21V20H23V11A4,4 0 0,0 19,7M7,13A3,3 0 0,0 10,10A3,3 0 0,0 7,7A3,3 0 0,0 4,10A3,3 0 0,0 7,13Z", mt = "M5,11L6.5,6.5H17.5L19,11M17.5,16A1.5,1.5 0 0,1 16,14.5A1.5,1.5 0 0,1 17.5,13A1.5,1.5 0 0,1 19,14.5A1.5,1.5 0 0,1 17.5,16M6.5,16A1.5,1.5 0 0,1 5,14.5A1.5,1.5 0 0,1 6.5,13A1.5,1.5 0 0,1 8,14.5A1.5,1.5 0 0,1 6.5,16M18.92,6C18.72,5.42 18.16,5 17.5,5H6.5C5.84,5 5.28,5.42 5.08,6L3,12V20A1,1 0 0,0 4,21H5A1,1 0 0,0 6,20V19H18V20A1,1 0 0,0 19,21H20A1,1 0 0,0 21,20V12L18.92,6Z", yt = "M18.92 2C18.72 1.42 18.16 1 17.5 1H6.5C5.84 1 5.29 1.42 5.08 2L3 8V16C3 16.55 3.45 17 4 17H5C5.55 17 6 16.55 6 16V15H18V16C18 16.55 18.45 17 19 17H20C20.55 17 21 16.55 21 16V8L18.92 2M6.5 12C5.67 12 5 11.33 5 10.5S5.67 9 6.5 9 8 9.67 8 10.5 7.33 12 6.5 12M17.5 12C16.67 12 16 11.33 16 10.5S16.67 9 17.5 9 19 9.67 19 10.5 18.33 12 17.5 12M5 7L6.5 2.5H17.5L19 7H5M7 20H11V18L17 21H13V23L7 20Z", vt = "M18.33 7.78A1 1 0 0 0 16.66 8.89A2 2 0 1 1 13 10V7.82A3 3 0 1 0 11 7.82V10A2 2 0 1 1 7.34 8.89A1 1 0 1 0 5.67 7.78A4 4 0 0 0 11 13.46V20A2 2 0 0 0 9 22H15A2 2 0 0 0 13 20V13.46A4 4 0 0 0 18.33 7.78M12 4A1 1 0 1 1 11 5A1 1 0 0 1 12 4Z", bt = "M3 6H21C21.55 6 22 6.45 22 7C22 7.55 21.55 8 21 8V19H19V17H15V19H13V8H5V19H3V8C2.45 8 2 7.55 2 7C2 6.45 2.45 6 3 6M16 10.5V11H18V10.5C18 10.22 17.78 10 17.5 10H16.5C16.22 10 16 10.22 16 10.5M16 14.5V15H18V14.5C18 14.22 17.78 14 17.5 14H16.5C16.22 14 16 14.22 16 14.5Z", $t = "M8,3C6.89,3 6,3.89 6,5V21H18V5C18,3.89 17.11,3 16,3H8M8,5H16V19H8V5M13,11V13H15V11H13Z", xt = "M12,3C10.89,3 10,3.89 10,5H3V19H2V21H22V19H21V5C21,3.89 20.11,3 19,3H12M12,5H19V19H12V5M5,11H7V13H5V11Z", _t = "M3,13A9,9 0 0,0 12,22C12,17 7.97,13 3,13M12,5.5A2.5,2.5 0 0,1 14.5,8A2.5,2.5 0 0,1 12,10.5A2.5,2.5 0 0,1 9.5,8A2.5,2.5 0 0,1 12,5.5M5.6,10.25A2.5,2.5 0 0,0 8.1,12.75C8.63,12.75 9.12,12.58 9.5,12.31C9.5,12.37 9.5,12.43 9.5,12.5A2.5,2.5 0 0,0 12,15A2.5,2.5 0 0,0 14.5,12.5C14.5,12.43 14.5,12.37 14.5,12.31C14.88,12.58 15.37,12.75 15.9,12.75C17.28,12.75 18.4,11.63 18.4,10.25C18.4,9.25 17.81,8.4 16.97,8C17.81,7.6 18.4,6.74 18.4,5.75C18.4,4.37 17.28,3.25 15.9,3.25C15.37,3.25 14.88,3.41 14.5,3.69C14.5,3.63 14.5,3.56 14.5,3.5A2.5,2.5 0 0,0 12,1A2.5,2.5 0 0,0 9.5,3.5C9.5,3.56 9.5,3.63 9.5,3.69C9.12,3.41 8.63,3.25 8.1,3.25A2.5,2.5 0 0,0 5.6,5.75C5.6,6.74 6.19,7.6 7.03,8C6.19,8.4 5.6,9.25 5.6,10.25M12,22A9,9 0 0,0 21,13C16,13 12,17 12,22Z", wt = "M19,20H17V11H7V20H5V9L12,5L19,9V20M8,12H16V14H8V12M8,15H16V17H8V15M16,18V20H8V18H16Z", Ht = "M19,20H17V11H7V20H5V9L12,5L19,9V20M8,12H16V14H8V12Z", Vt = "M12 4A3.5 3.5 0 0 0 8.5 7.5H10.5A1.5 1.5 0 0 1 12 6A1.5 1.5 0 0 1 13.5 7.5A1.5 1.5 0 0 1 12 9C11.45 9 11 9.45 11 10V11.75L2.4 18.2A1 1 0 0 0 3 20H21A1 1 0 0 0 21.6 18.2L13 11.75V10.85A3.5 3.5 0 0 0 15.5 7.5A3.5 3.5 0 0 0 12 4M12 13.5L18 18H6Z", kt = "M11,18H13V16H11V18M12,2A10,10 0 0,0 2,12A10,10 0 0,0 12,22A10,10 0 0,0 22,12A10,10 0 0,0 12,2M12,20C7.59,20 4,16.41 4,12C4,7.59 7.59,4 12,4C16.41,4 20,7.59 20,12C20,16.41 16.41,20 12,20M12,6A4,4 0 0,0 8,10H10A2,2 0 0,1 12,8A2,2 0 0,1 14,10C14,12 11,11.75 11,15H13C13,12.75 16,12.5 16,10A4,4 0 0,0 12,6Z", Mt = "M12,3L2,12H5V20H19V12H22L12,3M10,8H14V18H12V10H10V8Z", At = "M12,2A7,7 0 0,0 5,9C5,11.38 6.19,13.47 8,14.74V17A1,1 0 0,0 9,18H15A1,1 0 0,0 16,17V14.74C17.81,13.47 19,11.38 19,9A7,7 0 0,0 12,2M9,21A1,1 0 0,0 10,22H14A1,1 0 0,0 15,21V20H9V21Z", Ct = "M11 15H6L13 1V9H18L11 23V15Z", Lt = "M12,17A2,2 0 0,0 14,15C14,13.89 13.1,13 12,13A2,2 0 0,0 10,15A2,2 0 0,0 12,17M18,8A2,2 0 0,1 20,10V20A2,2 0 0,1 18,22H6A2,2 0 0,1 4,20V10C4,8.89 4.9,8 6,8H7V6A5,5 0 0,1 12,1A5,5 0 0,1 17,6V8H18M12,3A3,3 0 0,0 9,6V8H15V6A3,3 0 0,0 12,3Z", Tt = "M18 1C15.24 1 13 3.24 13 6V8H4C2.9 8 2 8.89 2 10V20C2 21.11 2.9 22 4 22H16C17.11 22 18 21.11 18 20V10C18 8.9 17.11 8 16 8H15V6C15 4.34 16.34 3 18 3C19.66 3 21 4.34 21 6V8H23V6C23 3.24 20.76 1 18 1M10 13C11.1 13 12 13.89 12 15C12 16.11 11.11 17 10 17C8.9 17 8 16.11 8 15C8 13.9 8.9 13 10 13Z", St = "M10,0.2C9,0.2 8.2,1 8.2,2C8.2,3 9,3.8 10,3.8C11,3.8 11.8,3 11.8,2C11.8,1 11,0.2 10,0.2M15.67,1A7.33,7.33 0 0,0 23,8.33V7A6,6 0 0,1 17,1H15.67M18.33,1C18.33,3.58 20.42,5.67 23,5.67V4.33C21.16,4.33 19.67,2.84 19.67,1H18.33M21,1A2,2 0 0,0 23,3V1H21M7.92,4.03C7.75,4.03 7.58,4.06 7.42,4.11L2,5.8V11H3.8V7.33L5.91,6.67L2,22H3.8L6.67,13.89L9,17V22H10.8V15.59L8.31,11.05L9.04,8.18L10.12,10H15V8.2H11.38L9.38,4.87C9.08,4.37 8.54,4.03 7.92,4.03Z", Et = "M11,13H13V16H16V11H18L12,6L6,11H8V16H11V13M12,1L21,5V11C21,16.55 17.16,21.74 12,23C6.84,21.74 3,16.55 3,11V5L12,1Z", Rt = "M21,14V15C21,16.91 19.93,18.57 18.35,19.41L19,22H17L16.5,20C16.33,20 16.17,20 16,20H8C7.83,20 7.67,20 7.5,20L7,22H5L5.65,19.41C4.07,18.57 3,16.91 3,15V14H2V12H20V5A1,1 0 0,0 19,4C18.5,4 18.12,4.34 18,4.79C18.63,5.33 19,6.13 19,7H13A3,3 0 0,1 16,4C16.06,4 16.11,4 16.17,4C16.58,2.84 17.69,2 19,2A3,3 0 0,1 22,5V14H21V14M19,14H5V15A3,3 0 0,0 8,18H16A3,3 0 0,0 19,15V14Z", Zt = "M11,9H9V2H7V9H5V2H3V9C3,11.12 4.66,12.84 6.75,12.97V22H9.25V12.97C11.34,12.84 13,11.12 13,9V2H11V9M16,6V14H18.5V22H21V2C18.24,2 16,4.24 16,6Z", jt = "M12.5 7C12.5 5.89 13.39 5 14.5 5H18C19.1 5 20 5.9 20 7V9.16C18.84 9.57 18 10.67 18 11.97V14H12.5V7M6 11.96V14H11.5V7C11.5 5.89 10.61 5 9.5 5H6C4.9 5 4 5.9 4 7V9.15C5.16 9.56 6 10.67 6 11.96M20.66 10.03C19.68 10.19 19 11.12 19 12.12V15H5V12C5 10.9 4.11 10 3 10S1 10.9 1 12V17C1 18.1 1.9 19 3 19V21H5V19H19V21H21V19C22.1 19 23 18.1 23 17V12C23 10.79 21.91 9.82 20.66 10.03Z", zt = "M15,5V9H11V13H7V17H3V20H10V16H14V12H18V8H22V5H15Z", Dt = "M6,14H8L11,17H9L6,14M4,4H5V3A1,1 0 0,1 6,2H10A1,1 0 0,1 11,3V4H13V3A1,1 0 0,1 14,2H18A1,1 0 0,1 19,3V4H20A2,2 0 0,1 22,6V19A2,2 0 0,1 20,21V22H17V21H7V22H4V21A2,2 0 0,1 2,19V6A2,2 0 0,1 4,4M18,7A1,1 0 0,1 19,8A1,1 0 0,1 18,9A1,1 0 0,1 17,8A1,1 0 0,1 18,7M14,7A1,1 0 0,1 15,8A1,1 0 0,1 14,9A1,1 0 0,1 13,8A1,1 0 0,1 14,7M20,6H4V10H20V6M4,19H20V12H4V19M6,7A1,1 0 0,1 7,8A1,1 0 0,1 6,9A1,1 0 0,1 5,8A1,1 0 0,1 6,7M13,14H15L18,17H16L13,14Z", It = "M15 13V5A3 3 0 0 0 9 5V13A5 5 0 1 0 15 13M12 4A1 1 0 0 1 13 5V8H11V5A1 1 0 0 1 12 4Z", Bt = "M9,22H17V19.5C19.41,17.87 21,15.12 21,12V4A2,2 0 0,0 19,2H15C13.89,2 13,2.9 13,4V12H3C3,15.09 5,18 9,19.5V22M5.29,14H18.71C18.14,15.91 16.77,17.5 15,18.33V20H11V18.33C9,18 5.86,15.91 5.29,14M15,4H19V12H15V4M16,5V8H18V5H16Z", Pt = "M14.83,11.17C16.39,12.73 16.39,15.27 14.83,16.83C13.27,18.39 10.73,18.39 9.17,16.83L14.83,11.17M6,2H18A2,2 0 0,1 20,4V20A2,2 0 0,1 18,22H6A2,2 0 0,1 4,20V4A2,2 0 0,1 6,2M7,4A1,1 0 0,0 6,5A1,1 0 0,0 7,6A1,1 0 0,0 8,5A1,1 0 0,0 7,4M10,4A1,1 0 0,0 9,5A1,1 0 0,0 10,6A1,1 0 0,0 11,5A1,1 0 0,0 10,4M12,8A6,6 0 0,0 6,14A6,6 0 0,0 12,20A6,6 0 0,0 18,14A6,6 0 0,0 12,8Z", Ft = "M21 20V2H3V20H1V23H23V20M19 4V11H17V4M5 4H7V11H5M5 20V13H7V20M9 20V4H15V20M17 20V13H19V20Z";
const lt = {
  "mdi:bed": gt,
  "mdi:car": mt,
  "mdi:car-electric": yt,
  "mdi:coat-rack": vt,
  "mdi:desk": bt,
  "mdi:door": $t,
  "mdi:door-open": xt,
  "mdi:flower": _t,
  "mdi:garage": wt,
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
  "mdi:window-open-variant": Ft
};
function ct(i) {
  if (!i) return;
  const o = i.trim();
  if (o in lt) return lt[o];
  if (/^[Mm]\s*-?\d/.test(o)) return o;
}
class qt {
  constructor(o, t = {}) {
    S(this, "holdMs");
    S(this, "moveThresholdPx");
    S(this, "callbacks");
    S(this, "timer", null);
    S(this, "activeRoom", null);
    S(this, "startX", 0);
    S(this, "startY", 0);
    S(this, "didHold", !1);
    this.callbacks = o, this.holdMs = t.holdMs ?? 500, this.moveThresholdPx = t.moveThresholdPx ?? 10;
  }
  pointerDown(o, t, e) {
    var a, l;
    this.cancel(), this.activeRoom = o, this.startX = t, this.startY = e, this.didHold = !1, (l = (a = this.callbacks).onPressChange) == null || l.call(a, o, !0), this.timer = setTimeout(() => {
      var r, h;
      if (this.timer = null, !this.activeRoom) return;
      const c = this.activeRoom;
      this.didHold = !0, (h = (r = this.callbacks).onPressChange) == null || h.call(r, c, !1), this.callbacks.onHold(c);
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
function Ot(i = []) {
  return i.filter((o) => o.startsWith("light.") || o.startsWith("switch."));
}
const st = /* @__PURE__ */ new Set(["unknown", "unavailable", ""]);
function Gt(i, o) {
  const t = i.lights ?? [];
  let e = 0, a = -1, l;
  for (const u of t) {
    const g = o[u];
    if (!g || g.state !== "on") continue;
    e++;
    const E = u.startsWith("switch.") ? 255 : typeof g.attributes.brightness == "number" ? g.attributes.brightness : 255;
    E > a && (a = E, l = g);
  }
  if (e === 0 || !l)
    return { on: !1, count: 0, level: 0, rgb: null };
  const c = l.attributes.rgb_color, r = l.attributes.color_mode, h = Array.isArray(c) && c.length === 3 && c.every((u) => typeof u == "number") && r !== "brightness" ? [c[0], c[1], c[2]] : null;
  return {
    on: !0,
    count: e,
    level: Math.max(0.12, Math.min(1, a / 255)),
    rgb: h
  };
}
function Nt(i, o) {
  var a;
  const t = i.occupancy ?? [];
  if (t.length === 0) return "none";
  let e = !1;
  for (const l of t) {
    const c = ((a = o[l]) == null ? void 0 : a.state) ?? "unknown";
    if (c === "on") return "occupied";
    c === "off" && (e = !0);
  }
  return e ? "clear" : "nodata";
}
function Yt(i, o) {
  if (!i.temperature) return { kind: "none" };
  const t = o[i.temperature];
  if (!t || st.has(t.state)) return { kind: "nodata" };
  const e = Number.parseFloat(t.state);
  if (Number.isNaN(e)) return { kind: "nodata" };
  const a = typeof t.attributes.unit_of_measurement == "string" ? t.attributes.unit_of_measurement : "°";
  return { kind: "ok", value: e, unit: a };
}
function Wt(i, o) {
  const t = o[i.entity];
  if (!t || st.has(t.state)) return "nodata";
  const e = t.state.toLowerCase();
  return e === "on" || e === "open" || e === "opening" ? "open" : "closed";
}
function Xt(i, o) {
  const t = o[i.present_entity], e = i.present_state ?? "home";
  if (!!!(t && t.state === e)) return { present: !1, charging: !1 };
  let l = !1;
  if (i.charging_entity) {
    const c = o[i.charging_entity];
    if (c && !st.has(c.state)) {
      const r = c.state.toLowerCase();
      l = r === "on" || r === "charging";
    }
  }
  return { present: !0, charging: l };
}
function Ut(i, o = [62, 77]) {
  const [t, e] = o, a = Math.max(1, e - t), l = Math.max(0, Math.min(1, (i - t) / a)), c = [
    [0, [70, 130, 255]],
    [0.33, [90, 190, 230]],
    [0.53, [110, 200, 120]],
    [0.73, [250, 190, 70]],
    [1, [240, 100, 60]]
  ];
  for (let r = 1; r < c.length; r++) {
    const [h, u] = c[r - 1], [g, E] = c[r];
    if (l <= g) {
      const p = (l - h) / (g - h);
      return [
        Math.round(u[0] + (E[0] - u[0]) * p),
        Math.round(u[1] + (E[1] - u[1]) * p),
        Math.round(u[2] + (E[2] - u[2]) * p)
      ];
    }
  }
  return c[c.length - 1][1];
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
function d(i) {
  return i.toFixed(1);
}
function M(i) {
  return i.map((o) => `${d(o[0])},${d(o[1])}`).join(" ");
}
function Y(i) {
  return i.replaceAll("&", "&amp;").replaceAll("<", "&lt;").replaceAll(">", "&gt;").replaceAll('"', "&quot;");
}
function X(i, o, t) {
  return [i[0] + (o[0] - i[0]) * t, i[1] + (o[1] - i[1]) * t];
}
function nt(i, o, t, e, a) {
  const l = ct(i);
  if (!l) return "";
  const c = e / 24;
  return `<path fill="${a}" transform="translate(${d(o - e / 2)},${d(t - e / 2)}) scale(${c.toFixed(4)})" d="${l}"/>`;
}
function O(i, o) {
  const t = i.replace("#", "");
  if (t.length !== 6) return i;
  const e = Math.min(255, Math.max(0, Math.round(parseInt(t.slice(0, 2), 16) * o))), a = Math.min(255, Math.max(0, Math.round(parseInt(t.slice(2, 4), 16) * o))), l = Math.min(255, Math.max(0, Math.round(parseInt(t.slice(4, 6), 16) * o)));
  return `rgb(${e},${a},${l})`;
}
function Jt(i, o, t, e, a) {
  const l = (i.level ?? 0) * e, c = t * 0.92, [r, h] = i.segment, u = i.style === "double", g = i.color ?? (a ? "#d8dde6" : "#f6f7f9"), E = a ? "#9aa3b2" : "#cfd5df", p = a ? "rgba(60,68,82,0.45)" : "rgba(120,130,148,0.45)", b = a ? "#3b4250" : "#5a4d3c", s = (f, w, n, y) => {
    const x = X(r, h, f), A = X(r, h, w);
    return [o(x[0], x[1], l + n), o(A[0], A[1], l + n), o(A[0], A[1], l + y), o(x[0], x[1], l + y)];
  }, m = s(0, 1, 0, c), H = (m[0][2] + m[1][2] + m[2][2] + m[3][2]) / 4 + 0.15;
  let $ = `<polygon points="${M(m)}" fill="${g}" stroke="${E}" stroke-width="1.2" stroke-linejoin="round"/>`;
  $ += `<line x1="${d(m[3][0])}" y1="${d(m[3][1])}" x2="${d(m[2][0])}" y2="${d(m[2][1])}" stroke="${E}" stroke-width="1.8" stroke-linecap="round"/>`;
  const v = u ? [[0.03, 0.485], [0.515, 0.97]] : [[0.05, 0.95]];
  for (const [f, w] of v) {
    const n = s(f + (w - f) * 0.18, w - (w - f) * 0.18, c * 0.56, c * 0.86), y = s(f + (w - f) * 0.18, w - (w - f) * 0.18, c * 0.12, c * 0.44);
    $ += `<polygon points="${M(n)}" fill="none" stroke="${p}" stroke-width="0.8"/>`, $ += `<polygon points="${M(y)}" fill="none" stroke="${p}" stroke-width="0.8"/>`;
  }
  if (u) {
    const f = X(r, h, 0.5), w = o(f[0], f[1], l), n = o(f[0], f[1], l + c);
    $ += `<line x1="${d(w[0])}" y1="${d(w[1])}" x2="${d(n[0])}" y2="${d(n[1])}" stroke="${a ? "#4c5566" : "#8b94a5"}" stroke-width="1"/>`;
    const y = X(r, h, 0.43), x = X(r, h, 0.57), A = o(y[0], y[1], l + c * 0.48), L = o(x[0], x[1], l + c * 0.48);
    $ += `<circle cx="${d(A[0])}" cy="${d(A[1])}" r="1.4" fill="${b}"/>`, $ += `<circle cx="${d(L[0])}" cy="${d(L[1])}" r="1.4" fill="${b}"/>`;
  } else {
    const f = X(r, h, 0.82), w = o(f[0], f[1], l + c * 0.48);
    $ += `<circle cx="${d(w[0])}" cy="${d(w[1])}" r="1.3" fill="${b}"/>`;
  }
  return { depth: H, svg: `<g class="wall" aria-hidden="true">${$}</g>` };
}
function Qt(i, o, t, e, a) {
  const l = (i.level ?? 0) * e, c = l + t * (i.sill ?? 0.28), r = l + t * (i.top ?? 0.88), [h, u] = i.segment, g = [o(h[0], h[1], c), o(u[0], u[1], c), o(u[0], u[1], r), o(h[0], h[1], r)], E = (g[0][2] + g[1][2] + g[2][2] + g[3][2]) / 4 + 0.35, p = a ? "rgba(130,190,245,0.42)" : "rgba(145,205,250,0.58)", b = a ? "#c7d1e0" : "#ffffff", s = Math.hypot(u[0] - h[0], u[1] - h[1]), m = i.panes ?? (s >= 48 ? 2 : 1);
  let H = `<polygon points="${M(g)}" fill="${p}" stroke="${b}" stroke-width="1.4" stroke-linejoin="round"/>`;
  H += `<line x1="${d(g[0][0])}" y1="${d(g[0][1])}" x2="${d(g[1][0])}" y2="${d(g[1][1])}" stroke="${b}" stroke-width="2" stroke-linecap="round"/>`;
  for (let $ = 1; $ < m; $++) {
    const v = X(h, u, $ / m), f = o(v[0], v[1], c), w = o(v[0], v[1], r);
    H += `<line x1="${d(f[0])}" y1="${d(f[1])}" x2="${d(w[0])}" y2="${d(w[1])}" stroke="${b}" stroke-width="1.1"/>`;
  }
  return { depth: E, svg: `<g class="wall" aria-hidden="true">${H}</g>` };
}
function te(i, o, t, e, a, l) {
  const c = (i.level ?? -1) * e, r = i.width ?? 68, h = i.length ?? 160, [u, g] = i.at, E = i.facing === "south" ? -1 : 1, p = i.color ?? (a ? "#6d7788" : "#8d95a3"), b = (i.body_style ?? "suv") === "suv", s = (q, Q, tt = 2) => t(u + q * (r / 2), g - Q * E * (h / 2), c + tt), m = `car-${l}-${Y(i.id)}`, H = `<linearGradient id="${m}" x1="0%" y1="0%" x2="100%" y2="100%"><stop offset="0%" stop-color="${O(p, 1.16)}"/><stop offset="50%" stop-color="${p}"/><stop offset="100%" stop-color="${O(p, 0.78)}"/></linearGradient>`, $ = [
    s(-1.06, 0.94, 0.5),
    s(1.06, 0.94, 0.5),
    s(1.06, -0.96, 0.5),
    s(-1.06, -0.96, 0.5)
  ], v = [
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
  ], f = 8, w = b ? [s(-0.68, 0.24, f), s(0.68, 0.24, f), s(0.68, -0.74, f), s(-0.68, -0.74, f)] : [s(-0.66, 0.16, f), s(0.66, 0.16, f), s(0.64, -0.52, f), s(-0.64, -0.52, f)], n = [
    s(-0.78, 0.5, 4),
    s(0.78, 0.5, 4),
    s(0.68, 0.24, f),
    s(-0.68, 0.24, f)
  ], y = b ? [s(-0.68, -0.74, f), s(0.68, -0.74, f), s(0.78, -0.9, 4.5), s(-0.78, -0.9, 4.5)] : [s(-0.64, -0.52, f), s(0.64, -0.52, f), s(0.76, -0.82, 4), s(-0.76, -0.82, 4)], x = [s(-0.88, 0.42, 4), s(-0.68, 0.22, f), s(-0.68, -0.72, f), s(-0.88, -0.82, 4.5)], A = [s(0.88, 0.42, 4), s(0.68, 0.22, f), s(0.68, -0.72, f), s(0.88, -0.82, 4.5)], L = [s(-1, 0.4, 4), s(-1.18, 0.34, 4), s(-1.16, 0.26, 4), s(-1, 0.3, 4)], V = [s(1, 0.4, 4), s(1.18, 0.34, 4), s(1.16, 0.26, 4), s(1, 0.3, 4)], z = [s(-0.82, 0.96, 3), s(-0.46, 0.99, 3), s(-0.5, 0.91, 3), s(-0.86, 0.87, 3)], Z = [s(0.82, 0.96, 3), s(0.46, 0.99, 3), s(0.5, 0.91, 3), s(0.86, 0.87, 3)], T = [s(-0.84, -0.96, 3), s(-0.48, -0.99, 3), s(-0.5, -0.92, 3), s(-0.88, -0.89, 3)], k = [s(0.84, -0.96, 3), s(0.48, -0.99, 3), s(0.5, -0.92, 3), s(0.88, -0.89, 3)], R = s(-0.46, 0.88, 3.2), _ = s(-0.54, 0.52, 4.2), D = s(0.46, 0.88, 3.2), W = s(0.54, 0.52, 4.2), K = s(-0.58, 0.16, f + 0.5), j = s(-0.58, -0.68, f + 0.5), I = s(0.58, 0.16, f + 0.5), B = s(0.58, -0.68, f + 0.5), P = a ? "#1c2330" : "#2c384a", F = O(p, 0.58), N = s(0, -0.22, f + 0.5), U = s(0, -0.44, f + 0.5);
  let C = '<g class="labels" aria-hidden="true">';
  return C += `<polygon points="${M($)}" fill="rgba(0,0,0,${a ? "0.42" : "0.22"})"/>`, C += `<polygon points="${M(L)}" fill="${O(p, 0.88)}" stroke="${F}" stroke-width="0.7"/>`, C += `<polygon points="${M(V)}" fill="${O(p, 0.88)}" stroke="${F}" stroke-width="0.7"/>`, C += `<polygon points="${M(v)}" fill="url(#${m})" stroke="${F}" stroke-width="1.1" stroke-linejoin="round"/>`, C += `<line x1="${d(R[0])}" y1="${d(R[1])}" x2="${d(_[0])}" y2="${d(_[1])}" stroke="${O(p, 0.72)}" stroke-width="0.8" opacity="0.65"/>`, C += `<line x1="${d(D[0])}" y1="${d(D[1])}" x2="${d(W[0])}" y2="${d(W[1])}" stroke="${O(p, 0.72)}" stroke-width="0.8" opacity="0.65"/>`, C += `<polygon points="${M(z)}" fill="#fff8dc" opacity="0.9"/>`, C += `<polygon points="${M(Z)}" fill="#fff8dc" opacity="0.9"/>`, C += `<polygon points="${M(T)}" fill="#d93829" opacity="0.88"/>`, C += `<polygon points="${M(k)}" fill="#d93829" opacity="0.88"/>`, C += `<polygon points="${M(n)}" fill="${P}" opacity="0.92"/>`, C += `<polygon points="${M(y)}" fill="${P}" opacity="0.9"/>`, C += `<polygon points="${M(x)}" fill="${P}" opacity="0.78"/>`, C += `<polygon points="${M(A)}" fill="${P}" opacity="0.78"/>`, C += `<polygon points="${M(w)}" fill="${O(p, 1.08)}" stroke="${O(p, 0.75)}" stroke-width="0.8"/>`, b && (C += `<line x1="${d(K[0])}" y1="${d(K[1])}" x2="${d(j[0])}" y2="${d(j[1])}" stroke="#333a45" stroke-width="1.3" stroke-linecap="round" opacity="0.8"/>`, C += `<line x1="${d(I[0])}" y1="${d(I[1])}" x2="${d(B[0])}" y2="${d(B[1])}" stroke="#333a45" stroke-width="1.3" stroke-linecap="round" opacity="0.8"/>`), C += `<text class="lbl sm" x="${d(N[0])}" y="${d(N[1])}" text-anchor="middle" style="fill:${a ? "#1c2230" : "#222834"};stroke:rgba(255,255,255,0.65);stroke-width:2px">${Y(i.name)}</text>`, o && (C += nt("mdi:lightning-bolt", U[0], U[1], 15, "#f59f00")), C += "</g>", { defs: H, svg: C };
}
function ee(i) {
  const { config: o, states: t, layer: e, projector: a, walls: l, darkMode: c, uid: r } = i, h = { ...G, ...o.view }, u = h.wall_height, g = h.lower_offset, E = o.temp_range ?? [62, 77], p = a.screen;
  let b = `<pattern id="hatch-${r}" width="6" height="6" patternUnits="userSpaceOnUse" patternTransform="rotate(45)"><rect width="6" height="6" fill="transparent"/><line x1="0" y1="0" x2="0" y2="6" stroke="var(--fp-nodata)" stroke-width="1.6" opacity="0.55"/></pattern>`, s = "", m = "", H = "";
  const $ = [...o.rooms].sort((n, y) => (n.level ?? 0) - (y.level ?? 0));
  for (const n of $) {
    const y = (n.level ?? 0) * g, x = n.polygon.map((j) => p(j[0], j[1], y)), A = n.outdoor ? "var(--fp-floor-out)" : n.utility ? "var(--fp-floor-util)" : n.level ? "var(--fp-floor-lower)" : "var(--fp-floor)", L = Gt(n, t), V = Nt(n, t), z = Yt(n, t), Z = ft(n.polygon), T = p(Z[0], Z[1], y);
    let k = "";
    if (n.stairs && n.polygon.length === 4) {
      const j = n.polygon.map((q) => q[1]), I = n.polygon.map((q) => q[0]), B = Math.min(...j), P = Math.max(...j), F = Math.min(...I), N = Math.max(...I), U = [
        p(F, B, y),
        p(N, B, y),
        p(N, P, y - g),
        p(F, P, y - g)
      ];
      k += `<polygon class="floor" points="${M(U)}" fill="${A}" stroke="none"/>`;
      const C = 9;
      for (let q = 0; q <= C; q++) {
        const Q = B + (P - B) * q / C, tt = y - g * q / C, it = p(F, Q, tt), rt = p(N, Q, tt);
        k += `<line x1="${d(it[0])}" y1="${d(it[1])}" x2="${d(rt[0])}" y2="${d(rt[1])}" stroke="var(--fp-wall-dark)" stroke-width="1.2"/>`;
      }
    } else
      k += `<polygon class="floor" points="${M(x)}" fill="${A}" stroke="none"/>`;
    if (e === "lights" && L.on) {
      const j = L.rgb ? L.rgb.join(",") : "255,196,100", I = `g-${r}-${Y(n.id)}`;
      b += `<radialGradient id="${I}" cx="50%" cy="50%" r="70%"><stop offset="0" stop-color="rgb(${j})" stop-opacity="${(0.35 + 0.6 * L.level).toFixed(2)}"/><stop offset="1" stop-color="rgb(${j})" stop-opacity="${(0.12 + 0.28 * L.level).toFixed(2)}"/></radialGradient>`, k += `<polygon points="${M(x)}" fill="url(#${I})"/>`;
    }
    if (e === "temp")
      if (z.kind === "ok") {
        const j = Ut(z.value, E).join(",");
        k += `<polygon points="${M(x)}" fill="rgb(${j})" fill-opacity="${c ? "0.45" : "0.38"}"/>`;
      } else z.kind === "nodata" && (k += `<polygon points="${M(x)}" fill="url(#hatch-${r})"/>`);
    if (e === "security" && (k += `<polygon points="${M(x)}" fill="var(--fp-card)" fill-opacity="0.35"/>`), e !== "temp")
      if (V === "occupied") {
        const j = n.polygon.map((U) => U[0]), I = Math.max(...j) - Math.min(...j), B = Math.min(26, Math.max(10, I * a.scale * 0.32)), P = B * Math.cos(a.tiltRad) + 3, F = `o-${r}-${Y(n.id)}`;
        b += `<radialGradient id="${F}"><stop offset="0" stop-color="var(--fp-accent)" stop-opacity="0.55"/><stop offset="1" stop-color="var(--fp-accent)" stop-opacity="0"/></radialGradient>`;
        const N = n.small ? T[1] : T[1] + 12;
        k += `<ellipse class="pulse" cx="${d(T[0])}" cy="${d(N)}" rx="${d(B)}" ry="${d(P)}" fill="url(#${F})"/>`;
      } else V === "nodata" && (k += `<polygon points="${M(x)}" fill="url(#hatch-${r})"/>`);
    const R = !n.utility, _ = n.label_at ? p(n.label_at[0], n.label_at[1], y) : T, D = [n.name];
    (n.lights ?? []).length > 0 && D.push(L.on ? `lights on ${Math.round(L.level * 100)}%` : "lights off"), V === "occupied" ? D.push("occupied") : V === "clear" ? D.push("empty") : V === "nodata" && D.push("occupancy no data"), z.kind === "ok" ? D.push(`${Math.round(z.value)} degrees`) : z.kind === "nodata" && D.push("temperature no data");
    const W = R && n.small ? `<circle class="hit" cx="${d(_[0])}" cy="${d(_[1])}" r="23"/>` : "", K = R ? `<g class="room" tabindex="0" role="button" aria-label="${Y(D.join(", "))}" data-room="${Y(n.id)}">${k}${W}</g>` : `<g aria-hidden="true">${k}</g>`;
    if ((n.level ?? 0) < 0 ? s += K : m += K, !n.no_label && !n.utility) {
      const j = e === "lights" && L.on;
      if (n.small || n.stairs)
        if (n.icon) {
          const I = _[1] - (e === "temp" && z.kind !== "none" ? 6 : 0);
          H += nt(n.icon, _[0], I, 18, j ? "#d98c00" : "var(--fp-muted)");
        } else n.label && (H += `<text class="lbl sm" x="${d(_[0])}" y="${d(_[1] + 4)}" text-anchor="middle">${Y(n.label)}</text>`);
      else
        H += `<text class="lbl" x="${d(_[0])}" y="${d(_[1] - 2)}" text-anchor="middle">${Y(n.label ?? n.name)}</text>`;
      if (e === "temp" && z.kind !== "none") {
        const I = z.kind === "ok" ? `${Math.round(z.value)}°` : "no data";
        H += `<text class="lbl temp" x="${d(_[0])}" y="${d(_[1] + (n.small ? 16 : 12))}" text-anchor="middle">${I}</text>`;
      } else e === "lights" && !n.small && L.on && L.count > 0 && (H += `<text class="lbl temp" x="${d(_[0])}" y="${d(_[1] + 11)}" text-anchor="middle">${Math.round(L.level * 100)}%</text>`);
      V === "nodata" && e !== "temp" && (H += nt(
        "mdi:help-circle-outline",
        _[0] + (n.small ? 13 : 30),
        _[1] - (n.small ? 10 : 6),
        13,
        "var(--fp-nodata)"
      ));
    }
  }
  let v = "";
  for (const n of o.vehicles ?? []) {
    const y = Xt(n, t);
    if (!y.present) continue;
    const x = te(n, y.charging, p, g, c, r);
    b += x.defs, v += x.svg;
  }
  const f = [], w = [-0.6, -0.8];
  for (const n of l) {
    if (n.kind === "open")
      continue;
    const y = n.kind === "low" ? u * 0.4 : n.kind === "rail" ? u * 0.35 : u, x = n.zhiBase + y, A = [
      p(n.a[0], n.a[1], n.zlo),
      p(n.b[0], n.b[1], n.zlo),
      p(n.b[0], n.b[1], x),
      p(n.a[0], n.a[1], x)
    ], L = n.b[0] - n.a[0], V = n.b[1] - n.a[1], z = Math.hypot(L, V) || 1, T = Math.abs((-V * w[0] + L * w[1]) / z) > 0.6 ? "var(--fp-wall)" : "var(--fp-wall-dark)", k = (A[0][2] + A[1][2] + A[2][2] + A[3][2]) / 4;
    f.push({
      depth: k,
      svg: `<g class="wall"><polygon points="${M(A)}" fill="${T}" fill-opacity="${n.kind === "rail" ? "0.55" : "0.85"}"/><line x1="${d(A[3][0])}" y1="${d(A[3][1])}" x2="${d(A[2][0])}" y2="${d(A[2][1])}" stroke="var(--fp-cap)" stroke-width="${n.kind === "rail" ? "1.2" : "2"}" stroke-linecap="round"/></g>`
    });
  }
  for (const n of o.doors ?? [])
    f.push(Jt(n, p, u, g, c));
  for (const n of o.windows ?? [])
    f.push(Qt(n, p, u, g, c));
  for (const n of o.openings ?? []) {
    const y = (n.level ?? 0) * g, x = Wt(n, t), A = n.kind === "window" ? y + u * 0.28 : y, L = n.kind === "window" ? y + u * 0.88 : y + u * (n.kind === "garage" ? 0.8 : 0.9), V = [
      p(n.segment[0][0], n.segment[0][1], A),
      p(n.segment[1][0], n.segment[1][1], A),
      p(n.segment[1][0], n.segment[1][1], L),
      p(n.segment[0][0], n.segment[0][1], L)
    ], z = (V[0][2] + V[2][2]) / 2 + 0.5, Z = e === "security" || x === "open", T = x === "open" ? "var(--fp-warn)" : x === "nodata" ? "var(--fp-nodata)" : "var(--fp-ok)";
    let k = "";
    if (n.kind === "window" && !Z && x === "closed") {
      const R = c ? "rgba(130,190,245,0.42)" : "rgba(145,205,250,0.58)", _ = c ? "#c7d1e0" : "#ffffff";
      k += `<polygon points="${M(V)}" fill="${R}" stroke="${_}" stroke-width="1.4" stroke-linejoin="round"/>`, k += `<line x1="${d(V[0][0])}" y1="${d(V[0][1])}" x2="${d(V[1][0])}" y2="${d(V[1][1])}" stroke="${_}" stroke-width="2" stroke-linecap="round"/>`;
    } else if (x === "open" && n.kind !== "window")
      k += `<polygon points="${M(V)}" fill="${T}" fill-opacity="0.18" stroke="${T}" stroke-width="2"/>`;
    else {
      const R = x === "open" ? "0.9" : Z ? "0.7" : "0.35";
      k += `<polygon points="${M(V)}" fill="${T}" fill-opacity="${R}"/>`;
    }
    if (Z) {
      const R = (V[2][0] + V[3][0]) / 2, _ = (V[2][1] + V[3][1]) / 2 - 8, D = x === "open" ? "Open" : x === "nodata" ? "?" : "✓";
      k += `<text class="lbl sm" x="${d(R)}" y="${d(_)}" text-anchor="middle" style="fill:${T}">${D}</text>`;
    }
    f.push({ depth: z, svg: `<g class="wall" aria-hidden="true">${k}</g>` });
  }
  return f.sort((n, y) => n.depth - y.depth), `<svg class="plan" viewBox="0 0 ${d(a.width)} ${d(a.height)}" role="group" aria-label="Floor plan, ${e} layer"><defs>${b}</defs>` + s + v + m + f.map((n) => n.svg).join("") + `<g class="labels">${H}</g></svg>`;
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
    S(this, "_root");
    S(this, "_config");
    S(this, "_hass");
    S(this, "_walls", []);
    S(this, "_projector");
    S(this, "_entities", []);
    S(this, "_lastSig", "");
    S(this, "_layer", "lights");
    S(this, "_uid");
    S(this, "_tapHold");
    S(this, "_shellBuilt", !1);
    S(this, "_toastTimer", null);
    this._uid = `fp${++oe}`, this._root = this.attachShadow({ mode: "open" }), this._tapHold = new qt({
      onTap: (t) => this._handleTap(t),
      onHold: (t) => this._handleHold(t),
      onPressChange: (t, e) => {
        const a = this._root.querySelector(`[data-room="${CSS.escape(t)}"]`);
        a == null || a.classList.toggle("pressing", e);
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
    for (const a of this._entities) {
      const l = t.states[a];
      if (!l)
        e.push(`${a}:-`);
      else {
        const c = l.attributes.brightness ?? "", r = Array.isArray(l.attributes.rgb_color) ? l.attributes.rgb_color.join(",") : "";
        e.push(`${a}:${l.state}:${c}:${r}`);
      }
    }
    return e.join("|");
  }
  _render() {
    this._config && (this._shellBuilt || (this._buildShell(), this._shellBuilt = !0), this._renderPlan());
  }
  _buildShell() {
    var l, c;
    const t = (l = this._config) == null ? void 0 : l.title, e = ((c = this._config) == null ? void 0 : c.show_legend) !== !1;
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
    `, this._root.querySelectorAll(".seg button").forEach((r) => {
      r.addEventListener("click", () => {
        const h = r.dataset.layer;
        !h || h === this._layer || (this._layer = h, this._lastSig = "", this._renderPlan());
      });
    });
    const a = this._root.querySelector(".plan-host");
    a && (a.addEventListener("pointerdown", (r) => {
      var u;
      if (r.button !== 0 && r.pointerType === "mouse") return;
      const h = (u = r.target) == null ? void 0 : u.closest(".room");
      h != null && h.dataset.room && this._tapHold.pointerDown(h.dataset.room, r.clientX, r.clientY);
    }), a.addEventListener("pointermove", (r) => {
      this._tapHold.pointerMove(r.clientX, r.clientY);
    }), a.addEventListener("pointerup", () => {
      this._tapHold.pointerUp();
    }), a.addEventListener("pointercancel", () => {
      this._tapHold.cancel();
    }), a.addEventListener("contextmenu", (r) => {
      var h;
      (h = r.target) != null && h.closest(".room") && r.preventDefault();
    }), a.addEventListener("keydown", (r) => {
      var u;
      const h = (u = r.target) == null ? void 0 : u.closest(".room");
      h != null && h.dataset.room && (r.key === "Enter" || r.key === " " ? (r.preventDefault(), this._handleTap(h.dataset.room)) : (r.key === "l" || r.key === "L") && (r.preventDefault(), this._handleHold(h.dataset.room)));
    }));
  }
  _renderPlan() {
    var l;
    if (!this._config || !this._projector) return;
    const t = this._isDark();
    this.toggleAttribute("data-dark", t), this._root.querySelectorAll(".seg button").forEach((c) => {
      c.setAttribute("aria-pressed", String(c.dataset.layer === this._layer));
    });
    const e = this._root.querySelector(".plan-host");
    e && (e.innerHTML = ee({
      config: this._config,
      states: ((l = this._hass) == null ? void 0 : l.states) ?? {},
      layer: this._layer,
      projector: this._projector,
      walls: this._walls,
      darkMode: t,
      uid: this._uid
    }));
    const a = this._root.querySelector(".legend");
    a && (a.innerHTML = ne[this._layer]);
  }
  _findRoom(t) {
    var e;
    return (e = this._config) == null ? void 0 : e.rooms.find((a) => a.id === t);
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
    const e = Ot(t.lights);
    if (e.length === 0) {
      this._showToast(`${t.name}: no lights`);
      return;
    }
    const a = e.some((c) => {
      var r, h;
      return ((h = (r = this._hass) == null ? void 0 : r.states[c]) == null ? void 0 : h.state) === "on";
    }), l = a ? "turn_off" : "turn_on";
    this._hass.callService("homeassistant", l, { entity_id: e }), typeof navigator < "u" && typeof navigator.vibrate == "function" && navigator.vibrate(30), this._showToast(`${t.name} lights ${a ? "off" : "on"}`);
  }
  _executeAction(t, e) {
    var a;
    switch (t.action) {
      case "none":
        return;
      case "navigate":
        t.navigation_path && this._navigate(t.navigation_path);
        return;
      case "more-info": {
        const l = t.entity ?? ((a = e.lights) == null ? void 0 : a[0]) ?? e.temperature;
        if (!l) return;
        this.dispatchEvent(
          new CustomEvent("hass-more-info", {
            detail: { entityId: l },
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
        const l = t.perform_action ?? t.service;
        if (!l || !l.includes(".")) return;
        const [c, r] = l.split(".", 2);
        this._hass.callService(
          c,
          r,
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
    S(this, "_config");
    S(this, "_root");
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
    const t = { ...G, ...this._config.view }, e = this._config.default_layer ?? "lights", a = this._config.show_legend !== !1;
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
          <input id="legend" type="checkbox" ${a ? "checked" : ""} />
        </div>
        <p class="hint">Edit rooms, openings, and vehicles in the YAML code editor.</p>
      </div>
    `;
    const l = (u, g, E, p) => {
      const b = this._root.getElementById(u), s = this._root.getElementById(g);
      !b || !s || b.addEventListener("input", () => {
        s.textContent = `${b.value}${p}`, this._updateView(E, Number(b.value));
      });
    };
    l("rot", "rot-out", "rotation", "°"), l("tilt", "tilt-out", "tilt", "°"), l("wall", "wall-out", "wall_height", ""), l("lower", "lower-out", "lower_offset", "");
    const c = this._root.getElementById("title");
    c == null || c.addEventListener("change", () => {
      if (!this._config) return;
      const u = c.value.trim(), g = { ...this._config };
      u ? g.title = u : delete g.title, this._emit(g);
    });
    const r = this._root.getElementById("layer");
    r == null || r.addEventListener("change", () => {
      this._config && this._emit({ ...this._config, default_layer: r.value });
    });
    const h = this._root.getElementById("legend");
    h == null || h.addEventListener("change", () => {
      this._config && this._emit({ ...this._config, show_legend: h.checked });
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
