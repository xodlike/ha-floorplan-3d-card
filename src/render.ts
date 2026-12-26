import {
  DEFAULT_VIEW,
  polygonCentroid,
  type Projector,
  type WallSegment,
} from "./geometry";
import { resolveIconPath } from "./icons";
import {
  resolveLightEntities,
  resolveOpeningState,
  resolveRoomLight,
  resolveRoomOccupancy,
  resolveRoomTemperature,
  resolveVehicleState,
  tempToRgb,
  type StatesMap,
} from "./state";
import type {
  DoorConfig,
  Floorplan3DConfig,
  LayerName,
  Point2D,
  Point3D,
  VehicleConfig,
  WindowConfig,
} from "./types";

function fmt(n: number): string {
  return n.toFixed(1);
}

function ptsStr(pts: Point3D[]): string {
  return pts.map((p) => `${fmt(p[0])},${fmt(p[1])}`).join(" ");
}

function esc(text: string): string {
  return text
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;");
}

function lerp2(a: Point2D, b: Point2D, t: number): Point2D {
  return [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t];
}

function renderIcon(
  iconName: string | undefined,
  x: number,
  y: number,
  size: number,
  fill: string,
): string {
  const path = resolveIconPath(iconName);
  if (!path) return "";
  const scale = size / 24;
  return `<path fill="${fill}" transform="translate(${fmt(x - size / 2)},${fmt(y - size / 2)}) scale(${scale.toFixed(4)})" d="${path}"/>`;
}

function shadeHex(hex: string, factor: number): string {
  const clean = hex.replace("#", "");
  if (clean.length !== 6) return hex;
  const r = Math.min(255, Math.max(0, Math.round(parseInt(clean.slice(0, 2), 16) * factor)));
  const g = Math.min(255, Math.max(0, Math.round(parseInt(clean.slice(2, 4), 16) * factor)));
  const b = Math.min(255, Math.max(0, Math.round(parseInt(clean.slice(4, 6), 16) * factor)));
  return `rgb(${r},${g},${b})`;
}

function renderDoorDrawable(
  door: DoorConfig,
  S: Projector["screen"],
  wallHeight: number,
  lowerOffset: number,
  darkMode: boolean,
): { depth: number; svg: string } {
  const zb = (door.level ?? 0) * lowerOffset;
  const h = wallHeight * 0.92;
  const [a, b] = door.segment;
  const isDouble = door.style === "double";
  const fill = door.color ?? (darkMode ? "#d8dde6" : "#f6f7f9");
  const trim = darkMode ? "#9aa3b2" : "#cfd5df";
  const panelStroke = darkMode ? "rgba(60,68,82,0.45)" : "rgba(120,130,148,0.45)";
  const knobColor = darkMode ? "#3b4250" : "#5a4d3c";

  const quad = (t0: number, t1: number, z0: number, z1: number): Point3D[] => {
    const p0 = lerp2(a, b, t0);
    const p1 = lerp2(a, b, t1);
    return [S(p0[0], p0[1], zb + z0), S(p1[0], p1[1], zb + z0), S(p1[0], p1[1], zb + z1), S(p0[0], p0[1], zb + z1)];
  };

  const outer = quad(0, 1, 0, h);
  const depth = (outer[0][2] + outer[1][2] + outer[2][2] + outer[3][2]) / 4 + 0.15;

  // Detect near edge-on wall (e.g. vertical wall at rotation=0°) so doors stay unmistakably visible
  const faceW = Math.hypot(outer[1][0] - outer[0][0], outer[1][1] - outer[0][1]);
  const faceH = Math.hypot(outer[3][0] - outer[0][0], outer[3][1] - outer[0][1]);
  const edgeOn = Math.abs((outer[1][0] - outer[0][0]) * (outer[3][1] - outer[0][1]) - (outer[1][1] - outer[0][1]) * (outer[3][0] - outer[0][0])) < Math.max(1, faceW * faceH) * 0.22;

  let svg = `<polygon points="${ptsStr(outer)}" fill="${fill}" stroke="${trim}" stroke-width="1.2" stroke-linejoin="round"/>`;
  // Crisp white top header bar (especially clear on edge-on walls at rotation=0°)
  svg += `<line x1="${fmt(outer[3][0])}" y1="${fmt(outer[3][1])}" x2="${fmt(outer[2][0])}" y2="${fmt(outer[2][1])}" stroke="${fill}" stroke-width="${edgeOn ? "4.6" : "2.4"}" stroke-linecap="butt"/>`;
  svg += `<line x1="${fmt(outer[3][0])}" y1="${fmt(outer[3][1])}" x2="${fmt(outer[2][0])}" y2="${fmt(outer[2][1])}" stroke="${trim}" stroke-width="1.2" stroke-linecap="round"/>`;

  const leaves: [number, number][] = isDouble ? [[0.03, 0.485], [0.515, 0.97]] : [[0.05, 0.95]];
  for (const [l0, l1] of leaves) {
    // Upper and lower recessed panel bands
    const pTop = quad(l0 + (l1 - l0) * 0.18, l1 - (l1 - l0) * 0.18, h * 0.56, h * 0.86);
    const pBot = quad(l0 + (l1 - l0) * 0.18, l1 - (l1 - l0) * 0.18, h * 0.12, h * 0.44);
    svg += `<polygon points="${ptsStr(pTop)}" fill="none" stroke="${panelStroke}" stroke-width="0.8"/>`;
    svg += `<polygon points="${ptsStr(pBot)}" fill="none" stroke="${panelStroke}" stroke-width="0.8"/>`;
  }

  if (isDouble) {
    // Center seam between double French door leaves
    const mid = lerp2(a, b, 0.5);
    const mb = S(mid[0], mid[1], zb);
    const mt = S(mid[0], mid[1], zb + h);
    svg += `<line x1="${fmt(mb[0])}" y1="${fmt(mb[1])}" x2="${fmt(mt[0])}" y2="${fmt(mt[1])}" stroke="${darkMode ? "#4c5566" : "#8b94a5"}" stroke-width="${edgeOn ? "1.6" : "1"}"/>`;
    // Twin knobs near center seam
    const k1p = lerp2(a, b, 0.43);
    const k2p = lerp2(a, b, 0.57);
    const k1 = S(k1p[0], k1p[1], zb + (edgeOn ? h : h * 0.48));
    const k2 = S(k2p[0], k2p[1], zb + (edgeOn ? h : h * 0.48));
    svg += `<circle cx="${fmt(k1[0])}" cy="${fmt(k1[1])}" r="1.4" fill="${knobColor}"/>`;
    svg += `<circle cx="${fmt(k2[0])}" cy="${fmt(k2[1])}" r="1.4" fill="${knobColor}"/>`;
  } else {
    const kp = lerp2(a, b, 0.82);
    const k = S(kp[0], kp[1], zb + (edgeOn ? h : h * 0.48));
    svg += `<circle cx="${fmt(k[0])}" cy="${fmt(k[1])}" r="1.3" fill="${knobColor}"/>`;
  }

  return { depth, svg: `<g class="wall" aria-hidden="true">${svg}</g>` };
}

function renderWindowDrawable(
  win: WindowConfig,
  S: Projector["screen"],
  wallHeight: number,
  lowerOffset: number,
  darkMode: boolean,
): { depth: number; svg: string } {
  const zb = (win.level ?? 0) * lowerOffset;
  const z0 = zb + wallHeight * (win.sill ?? 0.28);
  const z1 = zb + wallHeight * (win.top ?? 0.88);
  const [a, b] = win.segment;
  const q = [S(a[0], a[1], z0), S(b[0], b[1], z0), S(b[0], b[1], z1), S(a[0], a[1], z1)];
  const depth = (q[0][2] + q[1][2] + q[2][2] + q[3][2]) / 4 + 0.35;

  const glass = darkMode ? "rgba(130,190,245,0.45)" : "rgba(145,205,250,0.62)";
  const glassCap = darkMode ? "#74b9ff" : "#5aa9e6";
  const frame = darkMode ? "#c7d1e0" : "#ffffff";
  const segLen = Math.hypot(b[0] - a[0], b[1] - a[1]);
  const panes = win.panes ?? (segLen >= 48 ? 2 : 1);

  const faceW = Math.hypot(q[1][0] - q[0][0], q[1][1] - q[0][1]);
  const faceH = Math.hypot(q[3][0] - q[0][0], q[3][1] - q[0][1]);
  const edgeOn = Math.abs((q[1][0] - q[0][0]) * (q[3][1] - q[0][1]) - (q[1][1] - q[0][1]) * (q[3][0] - q[0][0])) < Math.max(1, faceW * faceH) * 0.22;

  let svg = `<polygon points="${ptsStr(q)}" fill="${glass}" stroke="${frame}" stroke-width="1.4" stroke-linejoin="round"/>`;
  if (edgeOn) {
    // Crisp top-wall glass + white frame band so side-wall windows read clearly even at rotation=0°
    svg += `<line x1="${fmt(q[3][0])}" y1="${fmt(q[3][1])}" x2="${fmt(q[2][0])}" y2="${fmt(q[2][1])}" stroke="${frame}" stroke-width="5.2" stroke-linecap="butt"/>`;
    svg += `<line x1="${fmt(q[3][0])}" y1="${fmt(q[3][1])}" x2="${fmt(q[2][0])}" y2="${fmt(q[2][1])}" stroke="${glassCap}" stroke-width="2.8" stroke-linecap="butt"/>`;
    for (let i = 1; i < panes; i++) {
      const p = lerp2(a, b, i / panes);
      const tp = S(p[0], p[1], z1);
      svg += `<circle cx="${fmt(tp[0])}" cy="${fmt(tp[1])}" r="1.4" fill="${frame}"/>`;
    }
  } else {
    // Window sill highlight
    svg += `<line x1="${fmt(q[0][0])}" y1="${fmt(q[0][1])}" x2="${fmt(q[1][0])}" y2="${fmt(q[1][1])}" stroke="${frame}" stroke-width="2" stroke-linecap="round"/>`;
    // Mullion dividers
    for (let i = 1; i < panes; i++) {
      const p = lerp2(a, b, i / panes);
      const bot = S(p[0], p[1], z0);
      const top = S(p[0], p[1], z1);
      svg += `<line x1="${fmt(bot[0])}" y1="${fmt(bot[1])}" x2="${fmt(top[0])}" y2="${fmt(top[1])}" stroke="${frame}" stroke-width="1.1"/>`;
    }
  }

  return { depth, svg: `<g class="wall" aria-hidden="true">${svg}</g>` };
}

function renderSemiRealVehicle(
  v: VehicleConfig,
  charging: boolean,
  S: Projector["screen"],
  lowerOffset: number,
  darkMode: boolean,
  uid: string,
): { defs: string; svg: string } {
  const zb = (v.level ?? -1) * lowerOffset;
  const cw = v.width ?? 68;
  const cl = v.length ?? 160;
  const [cx, cy] = v.at;
  const dir = v.facing === "south" ? -1 : 1; // +1 = front points north (smaller y)
  const baseColor = v.color ?? (darkMode ? "#6d7788" : "#8d95a3");
  const isSuv = (v.body_style ?? "suv") === "suv";

  const pt = (nx: number, ny: number, zOff = 2): Point3D =>
    S(cx + nx * (cw / 2), cy - ny * dir * (cl / 2), zb + zOff);

  const gradId = `car-${uid}-${esc(v.id)}`;
  const defs =
    `<linearGradient id="${gradId}" x1="0%" y1="0%" x2="100%" y2="100%">` +
    `<stop offset="0%" stop-color="${shadeHex(baseColor, 1.16)}"/>` +
    `<stop offset="50%" stop-color="${baseColor}"/>` +
    `<stop offset="100%" stop-color="${shadeHex(baseColor, 0.78)}"/>` +
    `</linearGradient>`;

  // Ground shadow
  const shadow = [
    pt(-1.06, 0.94, 0.5),
    pt(1.06, 0.94, 0.5),
    pt(1.06, -0.96, 0.5),
    pt(-1.06, -0.96, 0.5),
  ];

  // Sculpted car body outline (tapered nose, rounded corners, square-ish SUV rear)
  const body = [
    pt(-0.74, 1.0, 2),
    pt(0.74, 1.0, 2),
    pt(0.96, 0.86, 2),
    pt(1.0, 0.52, 2),
    pt(1.0, -0.78, 2),
    pt(0.92, -0.96, 2),
    pt(0.76, -1.0, 2),
    pt(-0.76, -1.0, 2),
    pt(-0.92, -0.96, 2),
    pt(-1.0, -0.78, 2),
    pt(-1.0, 0.52, 2),
    pt(-0.96, 0.86, 2),
  ];

  // Elevated roof panel (gives subtle 3D car height!)
  const roofZ = 8;
  const roof = isSuv
    ? [pt(-0.68, 0.24, roofZ), pt(0.68, 0.24, roofZ), pt(0.68, -0.74, roofZ), pt(-0.68, -0.74, roofZ)]
    : [pt(-0.66, 0.16, roofZ), pt(0.66, 0.16, roofZ), pt(0.64, -0.52, roofZ), pt(-0.64, -0.52, roofZ)];

  // Windshield (sloping from hood up to roof)
  const windshield = [
    pt(-0.78, 0.50, 4),
    pt(0.78, 0.50, 4),
    pt(0.68, 0.24, roofZ),
    pt(-0.68, 0.24, roofZ),
  ];

  // Rear glass
  const rearGlass = isSuv
    ? [pt(-0.68, -0.74, roofZ), pt(0.68, -0.74, roofZ), pt(0.78, -0.90, 4.5), pt(-0.78, -0.90, 4.5)]
    : [pt(-0.64, -0.52, roofZ), pt(0.64, -0.52, roofZ), pt(0.76, -0.82, 4), pt(-0.76, -0.82, 4)];

  // Side windows
  const sideL = [pt(-0.88, 0.42, 4), pt(-0.68, 0.22, roofZ), pt(-0.68, -0.72, roofZ), pt(-0.88, -0.82, 4.5)];
  const sideR = [pt(0.88, 0.42, 4), pt(0.68, 0.22, roofZ), pt(0.68, -0.72, roofZ), pt(0.88, -0.82, 4.5)];

  // Side mirrors
  const mirL = [pt(-1.0, 0.40, 4), pt(-1.18, 0.34, 4), pt(-1.16, 0.26, 4), pt(-1.0, 0.30, 4)];
  const mirR = [pt(1.0, 0.40, 4), pt(1.18, 0.34, 4), pt(1.16, 0.26, 4), pt(1.0, 0.30, 4)];

  // Headlights & taillights
  const hlL = [pt(-0.82, 0.96, 3), pt(-0.46, 0.99, 3), pt(-0.50, 0.91, 3), pt(-0.86, 0.87, 3)];
  const hlR = [pt(0.82, 0.96, 3), pt(0.46, 0.99, 3), pt(0.50, 0.91, 3), pt(0.86, 0.87, 3)];
  const tlL = [pt(-0.84, -0.96, 3), pt(-0.48, -0.99, 3), pt(-0.50, -0.92, 3), pt(-0.88, -0.89, 3)];
  const tlR = [pt(0.84, -0.96, 3), pt(0.48, -0.99, 3), pt(0.50, -0.92, 3), pt(0.88, -0.89, 3)];

  // Hood crease lines
  const hcL0 = pt(-0.46, 0.88, 3.2);
  const hcL1 = pt(-0.54, 0.52, 4.2);
  const hcR0 = pt(0.46, 0.88, 3.2);
  const hcR1 = pt(0.54, 0.52, 4.2);

  // Dark roof rails (SUV detail)
  const railL0 = pt(-0.58, 0.16, roofZ + 0.5);
  const railL1 = pt(-0.58, -0.68, roofZ + 0.5);
  const railR0 = pt(0.58, 0.16, roofZ + 0.5);
  const railR1 = pt(0.58, -0.68, roofZ + 0.5);

  const glassFill = darkMode ? "#1c2330" : "#2c384a";
  const bodyStroke = shadeHex(baseColor, 0.58);
  const labelPt = pt(0, -0.22, roofZ + 0.5);
  const chargePt = pt(0, -0.44, roofZ + 0.5);

  let svg = `<g class="labels" aria-hidden="true">`;
  svg += `<polygon points="${ptsStr(shadow)}" fill="rgba(0,0,0,${darkMode ? "0.42" : "0.22"})"/>`;
  svg += `<polygon points="${ptsStr(mirL)}" fill="${shadeHex(baseColor, 0.88)}" stroke="${bodyStroke}" stroke-width="0.7"/>`;
  svg += `<polygon points="${ptsStr(mirR)}" fill="${shadeHex(baseColor, 0.88)}" stroke="${bodyStroke}" stroke-width="0.7"/>`;
  svg += `<polygon points="${ptsStr(body)}" fill="url(#${gradId})" stroke="${bodyStroke}" stroke-width="1.1" stroke-linejoin="round"/>`;
  // Hood creases
  svg += `<line x1="${fmt(hcL0[0])}" y1="${fmt(hcL0[1])}" x2="${fmt(hcL1[0])}" y2="${fmt(hcL1[1])}" stroke="${shadeHex(baseColor, 0.72)}" stroke-width="0.8" opacity="0.65"/>`;
  svg += `<line x1="${fmt(hcR0[0])}" y1="${fmt(hcR0[1])}" x2="${fmt(hcR1[0])}" y2="${fmt(hcR1[1])}" stroke="${shadeHex(baseColor, 0.72)}" stroke-width="0.8" opacity="0.65"/>`;
  // Headlights & taillights
  svg += `<polygon points="${ptsStr(hlL)}" fill="#fff8dc" opacity="0.9"/>`;
  svg += `<polygon points="${ptsStr(hlR)}" fill="#fff8dc" opacity="0.9"/>`;
  svg += `<polygon points="${ptsStr(tlL)}" fill="#d93829" opacity="0.88"/>`;
  svg += `<polygon points="${ptsStr(tlR)}" fill="#d93829" opacity="0.88"/>`;
  // Glass greenhouse
  svg += `<polygon points="${ptsStr(windshield)}" fill="${glassFill}" opacity="0.92"/>`;
  svg += `<polygon points="${ptsStr(rearGlass)}" fill="${glassFill}" opacity="0.9"/>`;
  svg += `<polygon points="${ptsStr(sideL)}" fill="${glassFill}" opacity="0.78"/>`;
  svg += `<polygon points="${ptsStr(sideR)}" fill="${glassFill}" opacity="0.78"/>`;
  // Roof
  svg += `<polygon points="${ptsStr(roof)}" fill="${shadeHex(baseColor, 1.08)}" stroke="${shadeHex(baseColor, 0.75)}" stroke-width="0.8"/>`;
  if (isSuv) {
    svg += `<line x1="${fmt(railL0[0])}" y1="${fmt(railL0[1])}" x2="${fmt(railL1[0])}" y2="${fmt(railL1[1])}" stroke="#333a45" stroke-width="1.3" stroke-linecap="round" opacity="0.8"/>`;
    svg += `<line x1="${fmt(railR0[0])}" y1="${fmt(railR0[1])}" x2="${fmt(railR1[0])}" y2="${fmt(railR1[1])}" stroke="#333a45" stroke-width="1.3" stroke-linecap="round" opacity="0.8"/>`;
  }
  svg += `<text class="lbl sm" x="${fmt(labelPt[0])}" y="${fmt(labelPt[1])}" text-anchor="middle" style="fill:${darkMode ? "#1c2230" : "#222834"};stroke:rgba(255,255,255,0.65);stroke-width:2px">${esc(v.name)}</text>`;
  if (charging) {
    svg += renderIcon("mdi:lightning-bolt", chargePt[0], chargePt[1], 15, "#f59f00");
  }
  svg += `</g>`;

  return { defs, svg };
}

export interface RenderOptions {
  config: Floorplan3DConfig;
  states: StatesMap;
  layer: LayerName;
  projector: Projector;
  walls: WallSegment[];
  darkMode: boolean;
  uid: string;
}

export function renderFloorplanSvg(opts: RenderOptions): string {
  const { config, states, layer, projector, walls, darkMode, uid } = opts;
  const view = { ...DEFAULT_VIEW, ...config.view };
  const H = view.wall_height;
  const lowerOffset = view.lower_offset;
  const tempRange = config.temp_range ?? [62, 77];
  const S = projector.screen;

  let defs =
    `<pattern id="hatch-${uid}" width="6" height="6" patternUnits="userSpaceOnUse" patternTransform="rotate(45)">` +
    `<rect width="6" height="6" fill="transparent"/>` +
    `<line x1="0" y1="0" x2="0" y2="6" stroke="var(--fp-nodata)" stroke-width="1.6" opacity="0.55"/>` +
    `</pattern>`;

  let lowerFloors = "";
  let upperFloors = "";
  let labels = "";

  const sortedRooms = [...config.rooms].sort((a, b) => (a.level ?? 0) - (b.level ?? 0));

  for (const r of sortedRooms) {
    const zb = (r.level ?? 0) * lowerOffset;
    const pts = r.polygon.map((p) => S(p[0], p[1], zb));
    const baseFill = r.outdoor
      ? "var(--fp-floor-out)"
      : r.utility
        ? "var(--fp-floor-util)"
        : r.level
          ? "var(--fp-floor-lower)"
          : "var(--fp-floor)";

    const light = resolveRoomLight(r, states);
    const occ = resolveRoomOccupancy(r, states);
    const temp = resolveRoomTemperature(r, states);
    const c = polygonCentroid(r.polygon);
    const cp = S(c[0], c[1], zb);

    let g = "";
    if (r.stairs && r.polygon.length === 4) {
      const ys = r.polygon.map((p) => p[1]);
      const xs = r.polygon.map((p) => p[0]);
      const yMin = Math.min(...ys);
      const yMax = Math.max(...ys);
      const xMin = Math.min(...xs);
      const xMax = Math.max(...xs);
      const sloped = [
        S(xMin, yMin, zb),
        S(xMax, yMin, zb),
        S(xMax, yMax, zb - lowerOffset),
        S(xMin, yMax, zb - lowerOffset),
      ];
      g += `<polygon class="floor" points="${ptsStr(sloped)}" fill="${baseFill}" stroke="none"/>`;
      const steps = 9;
      for (let i = 0; i <= steps; i++) {
        const y = yMin + ((yMax - yMin) * i) / steps;
        const z = zb - (lowerOffset * i) / steps;
        const a = S(xMin, y, z);
        const b = S(xMax, y, z);
        g += `<line x1="${fmt(a[0])}" y1="${fmt(a[1])}" x2="${fmt(b[0])}" y2="${fmt(b[1])}" stroke="var(--fp-wall-dark)" stroke-width="1.2"/>`;
      }
    } else {
      // No polygon border stroke so open-concept areas (e.g., living/dining/kitchen) flow seamlessly
      g += `<polygon class="floor" points="${ptsStr(pts)}" fill="${baseFill}" stroke="none"/>`;
    }

    if (layer === "lights") {
      if (r.light_zones && r.light_zones.length > 0) {
        const clipId = `clip-${uid}-${esc(r.id)}`;
        let zoneSvg = "";
        for (const z of r.light_zones) {
          const zl = resolveLightEntities(z.lights, states);
          if (!zl.on) continue;
          const rgb = zl.rgb ? zl.rgb.join(",") : "255,196,100";
          const zp = S(z.at[0], z.at[1], zb);
          const rx = (z.radius ?? 150) * projector.scale;
          const ry = rx * Math.cos(projector.tiltRad);
          const gradId = `gz-${uid}-${esc(r.id)}-${esc(z.id)}`;
          defs +=
            `<radialGradient id="${gradId}" cx="50%" cy="50%" r="50%">` +
            `<stop offset="0" stop-color="rgb(${rgb})" stop-opacity="${(0.36 + 0.56 * zl.level).toFixed(2)}"/>` +
            `<stop offset="0.65" stop-color="rgb(${rgb})" stop-opacity="${(0.14 + 0.24 * zl.level).toFixed(2)}"/>` +
            `<stop offset="1" stop-color="rgb(${rgb})" stop-opacity="0"/>` +
            `</radialGradient>`;
          zoneSvg += `<ellipse cx="${fmt(zp[0])}" cy="${fmt(zp[1])}" rx="${fmt(rx)}" ry="${fmt(ry)}" fill="url(#${gradId})"/>`;
        }
        if (zoneSvg) {
          defs += `<clipPath id="${clipId}"><polygon points="${ptsStr(pts)}"/></clipPath>`;
          g += `<g clip-path="url(#${clipId})">${zoneSvg}</g>`;
        }
      } else if (light.on) {
        const rgb = light.rgb ? light.rgb.join(",") : "255,196,100";
        const gradId = `g-${uid}-${esc(r.id)}`;
        defs +=
          `<radialGradient id="${gradId}" cx="50%" cy="50%" r="70%">` +
          `<stop offset="0" stop-color="rgb(${rgb})" stop-opacity="${(0.35 + 0.6 * light.level).toFixed(2)}"/>` +
          `<stop offset="1" stop-color="rgb(${rgb})" stop-opacity="${(0.12 + 0.28 * light.level).toFixed(2)}"/>` +
          `</radialGradient>`;
        g += `<polygon points="${ptsStr(pts)}" fill="url(#${gradId})"/>`;
      }
    }

    if (layer === "temp") {
      if (temp.kind === "ok") {
        const col = tempToRgb(temp.value, tempRange).join(",");
        g += `<polygon points="${ptsStr(pts)}" fill="rgb(${col})" fill-opacity="${darkMode ? "0.45" : "0.38"}"/>`;
      } else if (temp.kind === "nodata") {
        g += `<polygon points="${ptsStr(pts)}" fill="url(#hatch-${uid})"/>`;
      }
    }

    if (layer === "security") {
      g += `<polygon points="${ptsStr(pts)}" fill="var(--fp-card)" fill-opacity="0.35"/>`;
    }

    if (layer !== "temp") {
      if (occ === "occupied") {
        const xs = r.polygon.map((p) => p[0]);
        const span = Math.max(...xs) - Math.min(...xs);
        const rx = Math.min(26, Math.max(10, span * projector.scale * 0.32));
        const ry = rx * Math.cos(projector.tiltRad) + 3;
        const occGradId = `o-${uid}-${esc(r.id)}`;
        defs +=
          `<radialGradient id="${occGradId}">` +
          `<stop offset="0" stop-color="var(--fp-accent)" stop-opacity="0.55"/>` +
          `<stop offset="1" stop-color="var(--fp-accent)" stop-opacity="0"/>` +
          `</radialGradient>`;
        const oy = r.small ? cp[1] : cp[1] + 12;
        g += `<ellipse class="pulse" cx="${fmt(cp[0])}" cy="${fmt(oy)}" rx="${fmt(rx)}" ry="${fmt(ry)}" fill="url(#${occGradId})"/>`;
      } else if (occ === "nodata") {
        g += `<polygon points="${ptsStr(pts)}" fill="url(#hatch-${uid})"/>`;
      }
    }

    const interactive = !r.utility;
    const lp = r.label_at ? S(r.label_at[0], r.label_at[1], zb) : cp;

    const ariaParts = [r.name];
    if ((r.lights ?? []).length > 0) {
      ariaParts.push(light.on ? `lights on ${Math.round(light.level * 100)}%` : "lights off");
    }
    if (occ === "occupied") ariaParts.push("occupied");
    else if (occ === "clear") ariaParts.push("empty");
    else if (occ === "nodata") ariaParts.push("occupancy no data");
    if (temp.kind === "ok") ariaParts.push(`${Math.round(temp.value)} degrees`);
    else if (temp.kind === "nodata") ariaParts.push("temperature no data");

    const hitTarget =
      interactive && r.small
        ? `<circle class="hit" cx="${fmt(lp[0])}" cy="${fmt(lp[1])}" r="23"/>`
        : "";

    const groupSvg = interactive
      ? `<g class="room" tabindex="0" role="button" aria-label="${esc(ariaParts.join(", "))}" data-room="${esc(r.id)}">${g}${hitTarget}</g>`
      : `<g aria-hidden="true">${g}</g>`;

    if ((r.level ?? 0) < 0) lowerFloors += groupSvg;
    else upperFloors += groupSvg;

    if (!r.no_label && !r.utility) {
      const lit = layer === "lights" && light.on;
      if (r.small || r.stairs) {
        if (r.icon) {
          const iconY = lp[1] - (layer === "temp" && temp.kind !== "none" ? 6 : 0);
          labels += renderIcon(r.icon, lp[0], iconY, 18, lit ? "#d98c00" : "var(--fp-muted)");
        } else if (r.label) {
          labels += `<text class="lbl sm" x="${fmt(lp[0])}" y="${fmt(lp[1] + 4)}" text-anchor="middle">${esc(r.label)}</text>`;
        }
      } else {
        labels += `<text class="lbl" x="${fmt(lp[0])}" y="${fmt(lp[1] - 2)}" text-anchor="middle">${esc(r.label ?? r.name)}</text>`;
      }

      if (layer === "temp" && temp.kind !== "none") {
        const txt = temp.kind === "ok" ? `${Math.round(temp.value)}°` : "no data";
        labels += `<text class="lbl temp" x="${fmt(lp[0])}" y="${fmt(lp[1] + (r.small ? 16 : 12))}" text-anchor="middle">${txt}</text>`;
      } else if (layer === "lights" && !r.small && light.on && light.count > 0) {
        labels += `<text class="lbl temp" x="${fmt(lp[0])}" y="${fmt(lp[1] + 11)}" text-anchor="middle">${Math.round(light.level * 100)}%</text>`;
      }

      if (occ === "nodata" && layer !== "temp") {
        labels += renderIcon(
          "mdi:help-circle-outline",
          lp[0] + (r.small ? 13 : 30),
          lp[1] - (r.small ? 10 : 6),
          13,
          "var(--fp-nodata)",
        );
      }
    }
  }

  // Vehicles (semi-real sculpted silhouettes drawn on their level)
  let vehiclesSvg = "";
  for (const v of config.vehicles ?? []) {
    const vs = resolveVehicleState(v, states);
    if (!vs.present) continue;
    const rendered = renderSemiRealVehicle(v, vs.charging, S, lowerOffset, darkMode, uid);
    defs += rendered.defs;
    vehiclesSvg += rendered.svg;
  }

  // Walls, interior panelled doors, architectural windows, and sensor-backed openings depth-sorted back to front
  const drawables: { depth: number; svg: string }[] = [];
  const lightDir: [number, number] = [-0.6, -0.8];

  for (const w of walls) {
    if (w.kind === "open") {
      // Seamless open-concept transition — no wall or divider line
      continue;
    }

    const h = w.kind === "low" ? H * 0.4 : w.kind === "rail" ? H * 0.35 : H;
    const zhi = w.zhiBase + h;
    const q = [
      S(w.a[0], w.a[1], w.zlo),
      S(w.b[0], w.b[1], w.zlo),
      S(w.b[0], w.b[1], zhi),
      S(w.a[0], w.a[1], zhi),
    ];
    const dx = w.b[0] - w.a[0];
    const dy = w.b[1] - w.a[1];
    const len = Math.hypot(dx, dy) || 1;
    const shade = Math.abs((-dy * lightDir[0] + dx * lightDir[1]) / len);
    const fill = shade > 0.6 ? "var(--fp-wall)" : "var(--fp-wall-dark)";
    const depth = (q[0][2] + q[1][2] + q[2][2] + q[3][2]) / 4;
    drawables.push({
      depth,
      svg:
        `<g class="wall">` +
        `<polygon points="${ptsStr(q)}" fill="${fill}" fill-opacity="${w.kind === "rail" ? "0.55" : "0.85"}"/>` +
        `<line x1="${fmt(q[3][0])}" y1="${fmt(q[3][1])}" x2="${fmt(q[2][0])}" y2="${fmt(q[2][1])}" stroke="var(--fp-cap)" stroke-width="${w.kind === "rail" ? "1.2" : "2"}" stroke-linecap="round"/>` +
        `</g>`,
    });
  }

  // Panelled interior doors (single & double French doors)
  for (const d of config.doors ?? []) {
    drawables.push(renderDoorDrawable(d, S, H, lowerOffset, darkMode));
  }

  // Architectural static windows
  for (const win of config.windows ?? []) {
    drawables.push(renderWindowDrawable(win, S, H, lowerOffset, darkMode));
  }

  // Sensor-backed openings (doors, windows, garage doors)
  for (const o of config.openings ?? []) {
    const zb = (o.level ?? 0) * lowerOffset;
    const state = resolveOpeningState(o, states);
    const z0 = o.kind === "window" ? zb + H * 0.28 : zb;
    const z1 = o.kind === "window" ? zb + H * 0.88 : zb + H * (o.kind === "garage" ? 0.8 : 0.9);
    const q = [
      S(o.segment[0][0], o.segment[0][1], z0),
      S(o.segment[1][0], o.segment[1][1], z0),
      S(o.segment[1][0], o.segment[1][1], z1),
      S(o.segment[0][0], o.segment[0][1], z1),
    ];
    const depth = (q[0][2] + q[2][2]) / 2 + 0.5;
    const emph = layer === "security" || state === "open";
    const col =
      state === "open"
        ? "var(--fp-warn)"
        : state === "nodata"
          ? "var(--fp-nodata)"
          : "var(--fp-ok)";

    let svg = "";
    if (o.kind === "window" && !emph && state === "closed") {
      // Match architectural glass windows when closed outside security layer
      const glass = darkMode ? "rgba(130,190,245,0.42)" : "rgba(145,205,250,0.58)";
      const frame = darkMode ? "#c7d1e0" : "#ffffff";
      svg += `<polygon points="${ptsStr(q)}" fill="${glass}" stroke="${frame}" stroke-width="1.4" stroke-linejoin="round"/>`;
      svg += `<line x1="${fmt(q[0][0])}" y1="${fmt(q[0][1])}" x2="${fmt(q[1][0])}" y2="${fmt(q[1][1])}" stroke="${frame}" stroke-width="2" stroke-linecap="round"/>`;
    } else if (state === "open" && o.kind !== "window") {
      svg += `<polygon points="${ptsStr(q)}" fill="${col}" fill-opacity="0.18" stroke="${col}" stroke-width="2"/>`;
    } else {
      const op = state === "open" ? "0.9" : emph ? "0.7" : "0.35";
      svg += `<polygon points="${ptsStr(q)}" fill="${col}" fill-opacity="${op}"/>`;
    }
    if (emph) {
      const mx = (q[2][0] + q[3][0]) / 2;
      const my = (q[2][1] + q[3][1]) / 2 - 8;
      const badge = state === "open" ? "Open" : state === "nodata" ? "?" : "✓";
      svg += `<text class="lbl sm" x="${fmt(mx)}" y="${fmt(my)}" text-anchor="middle" style="fill:${col}">${badge}</text>`;
    }
    drawables.push({ depth, svg: `<g class="wall" aria-hidden="true">${svg}</g>` });
  }

  drawables.sort((a, b) => a.depth - b.depth);

  return (
    `<svg class="plan" viewBox="0 0 ${fmt(projector.width)} ${fmt(projector.height)}" role="group" aria-label="Floor plan, ${layer} layer">` +
    `<defs>${defs}</defs>` +
    lowerFloors +
    vehiclesSvg +
    upperFloors +
    drawables.map((d) => d.svg).join("") +
    `<g class="labels">${labels}</g>` +
    `</svg>`
  );
}
