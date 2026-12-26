import {
  DEFAULT_VIEW,
  polygonCentroid,
  type Projector,
  type WallSegment,
} from "./geometry";
import { resolveIconPath } from "./icons";
import {
  resolveOpeningState,
  resolveRoomLight,
  resolveRoomOccupancy,
  resolveRoomTemperature,
  resolveVehicleState,
  tempToRgb,
  type StatesMap,
} from "./state";
import type { Floorplan3DConfig, LayerName, Point3D } from "./types";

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
      g += `<polygon class="floor" points="${ptsStr(sloped)}" fill="${baseFill}" stroke="var(--fp-line)" stroke-width="1"/>`;
      const steps = 9;
      for (let i = 0; i <= steps; i++) {
        const y = yMin + ((yMax - yMin) * i) / steps;
        const z = zb - (lowerOffset * i) / steps;
        const a = S(xMin, y, z);
        const b = S(xMax, y, z);
        g += `<line x1="${fmt(a[0])}" y1="${fmt(a[1])}" x2="${fmt(b[0])}" y2="${fmt(b[1])}" stroke="var(--fp-wall-dark)" stroke-width="1.2"/>`;
      }
    } else {
      g += `<polygon class="floor" points="${ptsStr(pts)}" fill="${baseFill}" stroke="var(--fp-line)" stroke-width="1"/>`;
    }

    if (layer === "lights" && light.on) {
      const rgb = light.rgb ? light.rgb.join(",") : "255,196,100";
      const gradId = `g-${uid}-${esc(r.id)}`;
      defs +=
        `<radialGradient id="${gradId}" cx="50%" cy="50%" r="70%">` +
        `<stop offset="0" stop-color="rgb(${rgb})" stop-opacity="${(0.35 + 0.6 * light.level).toFixed(2)}"/>` +
        `<stop offset="1" stop-color="rgb(${rgb})" stop-opacity="${(0.12 + 0.28 * light.level).toFixed(2)}"/>` +
        `</radialGradient>`;
      g += `<polygon points="${ptsStr(pts)}" fill="url(#${gradId})"/>`;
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

  // Vehicles (drawn on their level above floor, below upper walls)
  let vehiclesSvg = "";
  for (const v of config.vehicles ?? []) {
    const vs = resolveVehicleState(v, states);
    if (!vs.present) continue;
    const zb = (v.level ?? -1) * lowerOffset;
    const cw = v.width ?? 64;
    const cl = v.length ?? 150;
    const [x, y] = v.at;
    const body = [
      S(x - cw / 2, y - cl / 2, zb + 2),
      S(x + cw / 2, y - cl / 2, zb + 2),
      S(x + cw / 2, y + cl / 2, zb + 2),
      S(x - cw / 2, y + cl / 2, zb + 2),
    ];
    const glass = [
      S(x - cw / 2 + 8, y - cl / 2 + 38, zb + 2),
      S(x + cw / 2 - 8, y - cl / 2 + 38, zb + 2),
      S(x + cw / 2 - 6, y - cl / 2 + 62, zb + 2),
      S(x - cw / 2 + 6, y - cl / 2 + 62, zb + 2),
    ];
    const lp = S(x, y + 20, zb);
    vehiclesSvg +=
      `<g class="labels" aria-hidden="true">` +
      `<polygon points="${ptsStr(body)}" fill="${darkMode ? "#59606d" : "#8d95a3"}" stroke="var(--fp-cap)" stroke-width="1" stroke-linejoin="round"/>` +
      `<polygon points="${ptsStr(glass)}" fill="${darkMode ? "#2a3039" : "#c7d2e2"}"/>` +
      `<text class="lbl sm" x="${fmt(lp[0])}" y="${fmt(lp[1])}" text-anchor="middle" style="fill:#fff;stroke:none">${esc(v.name)}</text>` +
      (vs.charging ? renderIcon("mdi:lightning-bolt", lp[0], lp[1] + 12, 14, "#ffd43b") : "") +
      `</g>`;
  }

  // Walls and openings depth-sorted back to front
  const drawables: { depth: number; svg: string }[] = [];
  const lightDir: [number, number] = [-0.6, -0.8];

  for (const w of walls) {
    if (w.kind === "open") {
      const a = S(w.a[0], w.a[1], w.zlo);
      const b = S(w.b[0], w.b[1], w.zlo);
      drawables.push({
        depth: (a[2] + b[2]) / 2 - 999,
        svg: `<line class="wall" x1="${fmt(a[0])}" y1="${fmt(a[1])}" x2="${fmt(b[0])}" y2="${fmt(b[1])}" stroke="var(--fp-line)" stroke-width="1" stroke-dasharray="3 3"/>`,
      });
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
        `<polygon points="${ptsStr(q)}" fill="${fill}" fill-opacity="${w.kind === "rail" ? "0.55" : "0.82"}"/>` +
        `<line x1="${fmt(q[3][0])}" y1="${fmt(q[3][1])}" x2="${fmt(q[2][0])}" y2="${fmt(q[2][1])}" stroke="var(--fp-cap)" stroke-width="${w.kind === "rail" ? "1.2" : "2"}" stroke-linecap="round"/>` +
        `</g>`,
    });
  }

  for (const o of config.openings ?? []) {
    const zb = (o.level ?? 0) * lowerOffset;
    const state = resolveOpeningState(o, states);
    const z0 = o.kind === "window" ? zb + H * 0.35 : zb;
    const z1 = o.kind === "window" ? zb + H * 0.85 : zb + H * (o.kind === "garage" ? 0.8 : 0.9);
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
    const op = state === "open" ? "0.9" : emph ? "0.7" : "0.35";

    let svg = "";
    if (state === "open" && o.kind !== "window") {
      svg += `<polygon points="${ptsStr(q)}" fill="${col}" fill-opacity="0.18" stroke="${col}" stroke-width="2"/>`;
    } else {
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
