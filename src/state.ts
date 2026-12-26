import type {
  Floorplan3DConfig,
  HassEntity,
  OpeningConfig,
  RoomConfig,
  VehicleConfig,
} from "./types";

export const NO_DATA_STATES = new Set(["unknown", "unavailable", ""]);

export type StatesMap = Record<string, HassEntity | undefined>;

export interface RoomLightState {
  on: boolean;
  count: number;
  level: number;
  rgb: [number, number, number] | null;
}

export type OccupancyState = "none" | "occupied" | "clear" | "nodata";

export type TemperatureState =
  | { kind: "none" }
  | { kind: "nodata" }
  | { kind: "ok"; value: number; unit: string };

export type OpeningState = "open" | "closed" | "nodata";

export interface VehicleState {
  present: boolean;
  charging: boolean;
}

export function resolveLightEntities(entities: string[], states: StatesMap): RoomLightState {
  let onCount = 0;
  let bestBrightness = -1;
  let bestEntity: HassEntity | undefined;

  for (const id of entities) {
    const entity = states[id];
    if (!entity || entity.state !== "on") continue;
    onCount++;
    const rawBrightness = id.startsWith("switch.")
      ? 255
      : typeof entity.attributes.brightness === "number"
        ? entity.attributes.brightness
        : 255;
    if (rawBrightness > bestBrightness) {
      bestBrightness = rawBrightness;
      bestEntity = entity;
    }
  }

  if (onCount === 0 || !bestEntity) {
    return { on: false, count: 0, level: 0, rgb: null };
  }

  const rgbAttr = bestEntity.attributes.rgb_color;
  const colorMode = bestEntity.attributes.color_mode;
  const rgb: [number, number, number] | null =
    Array.isArray(rgbAttr) &&
    rgbAttr.length === 3 &&
    rgbAttr.every((v) => typeof v === "number") &&
    colorMode !== "brightness"
      ? [rgbAttr[0], rgbAttr[1], rgbAttr[2]]
      : null;

  return {
    on: true,
    count: onCount,
    level: Math.max(0.12, Math.min(1, bestBrightness / 255)),
    rgb,
  };
}

export function resolveRoomLight(room: RoomConfig, states: StatesMap): RoomLightState {
  const all = new Set<string>(room.lights ?? []);
  for (const z of room.light_zones ?? []) {
    for (const id of z.lights) all.add(id);
  }
  return resolveLightEntities([...all], states);
}

/**
 * Resolves occupancy across one or more binary sensors.
 * - Any sensor 'on' => 'occupied'
 * - Otherwise any sensor 'off' => 'clear'
 * - Otherwise (all 'unknown' / 'unavailable' / missing) => 'nodata' (never 'clear'!)
 */
export function resolveRoomOccupancy(room: RoomConfig, states: StatesMap): OccupancyState {
  const entities = room.occupancy ?? [];
  if (entities.length === 0) return "none";

  let hasClear = false;
  for (const id of entities) {
    const s = states[id]?.state ?? "unknown";
    if (s === "on") return "occupied";
    if (s === "off") hasClear = true;
  }
  return hasClear ? "clear" : "nodata";
}

export function resolveRoomTemperature(room: RoomConfig, states: StatesMap): TemperatureState {
  if (!room.temperature) return { kind: "none" };
  const entity = states[room.temperature];
  if (!entity || NO_DATA_STATES.has(entity.state)) return { kind: "nodata" };
  const value = Number.parseFloat(entity.state);
  if (Number.isNaN(value)) return { kind: "nodata" };
  const unit =
    typeof entity.attributes.unit_of_measurement === "string"
      ? entity.attributes.unit_of_measurement
      : "°";
  return { kind: "ok", value, unit };
}

export function resolveOpeningState(opening: OpeningConfig, states: StatesMap): OpeningState {
  const entity = states[opening.entity];
  if (!entity || NO_DATA_STATES.has(entity.state)) return "nodata";
  const s = entity.state.toLowerCase();
  if (s === "on" || s === "open" || s === "opening") return "open";
  return "closed";
}

export function resolveVehicleState(vehicle: VehicleConfig, states: StatesMap): VehicleState {
  const presentEntity = states[vehicle.present_entity];
  const expected = vehicle.present_state ?? "home";
  const present = Boolean(presentEntity && presentEntity.state === expected);
  if (!present) return { present: false, charging: false };

  let charging = false;
  if (vehicle.charging_entity) {
    const ch = states[vehicle.charging_entity];
    if (ch && !NO_DATA_STATES.has(ch.state)) {
      const s = ch.state.toLowerCase();
      charging = s === "on" || s === "charging";
    }
  }
  return { present: true, charging };
}

export function tempToRgb(
  value: number,
  range: [number, number] = [62, 77],
): [number, number, number] {
  const [minT, maxT] = range;
  const span = Math.max(1, maxT - minT);
  const norm = Math.max(0, Math.min(1, (value - minT) / span));

  const stops: [number, [number, number, number]][] = [
    [0.0, [70, 130, 255]],
    [0.33, [90, 190, 230]],
    [0.53, [110, 200, 120]],
    [0.73, [250, 190, 70]],
    [1.0, [240, 100, 60]],
  ];

  for (let i = 1; i < stops.length; i++) {
    const [p0, c0] = stops[i - 1];
    const [p1, c1] = stops[i];
    if (norm <= p1) {
      const t = (norm - p0) / (p1 - p0);
      return [
        Math.round(c0[0] + (c1[0] - c0[0]) * t),
        Math.round(c0[1] + (c1[1] - c0[1]) * t),
        Math.round(c0[2] + (c1[2] - c0[2]) * t),
      ];
    }
  }
  return stops[stops.length - 1][1];
}

export function collectReferencedEntities(config: Floorplan3DConfig): string[] {
  const ids = new Set<string>();
  for (const r of config.rooms) {
    for (const id of r.lights ?? []) ids.add(id);
    for (const z of r.light_zones ?? []) {
      for (const id of z.lights) ids.add(id);
    }
    for (const id of r.occupancy ?? []) ids.add(id);
    if (r.temperature) ids.add(r.temperature);
  }
  for (const o of config.openings ?? []) ids.add(o.entity);
  for (const v of config.vehicles ?? []) {
    ids.add(v.present_entity);
    if (v.charging_entity) ids.add(v.charging_entity);
  }
  return [...ids];
}
