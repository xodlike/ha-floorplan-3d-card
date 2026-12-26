import { describe, expect, it } from "vitest";
import {
  resolveOpeningState,
  resolveRoomLight,
  resolveRoomOccupancy,
  resolveRoomTemperature,
  resolveVehicleState,
  tempToRgb,
  type StatesMap,
} from "../src/state";
import type { OpeningConfig, RoomConfig, VehicleConfig } from "../src/types";

const BASE_ROOM: RoomConfig = {
  id: "room",
  name: "Room",
  polygon: [
    [0, 0],
    [10, 0],
    [10, 10],
    [0, 10],
  ],
  lights: ["light.main", "light.lamp", "switch.sconce"],
  occupancy: ["binary_sensor.occ_1", "binary_sensor.occ_2"],
  temperature: "sensor.room_temp",
};

describe("state mapping", () => {
  it("scales light brightness and extracts rgb_color when color_mode is not brightness", () => {
    const states: StatesMap = {
      "light.main": {
        entity_id: "light.main",
        state: "on",
        attributes: { brightness: 128, color_mode: "xy", rgb_color: [255, 160, 80] },
      },
      "light.lamp": {
        entity_id: "light.lamp",
        state: "off",
        attributes: {},
      },
    };
    const res = resolveRoomLight(BASE_ROOM, states);
    expect(res.on).toBe(true);
    expect(res.count).toBe(1);
    expect(res.level).toBeCloseTo(128 / 255, 2);
    expect(res.rgb).toEqual([255, 160, 80]);
  });

  it("treats switch lights as full brightness when on", () => {
    const states: StatesMap = {
      "switch.sconce": { entity_id: "switch.sconce", state: "on", attributes: {} },
    };
    const res = resolveRoomLight(BASE_ROOM, states);
    expect(res.on).toBe(true);
    expect(res.level).toBe(1);
    expect(res.rgb).toBeNull();
  });

  it("includes lights from light_zones when resolving room light state", () => {
    const greatRoom: RoomConfig = {
      id: "great",
      name: "Great Room",
      polygon: [
        [0, 0],
        [20, 0],
        [20, 20],
        [0, 20],
      ],
      light_zones: [
        { id: "chandelier", at: [5, 5], radius: 100, lights: ["light.chandelier"] },
        { id: "main", at: [15, 15], radius: 120, lights: ["light.main"] },
      ],
    };
    const res = resolveRoomLight(greatRoom, {
      "light.chandelier": {
        entity_id: "light.chandelier",
        state: "on",
        attributes: { brightness: 204, color_mode: "brightness" },
      },
    });
    expect(res.on).toBe(true);
    expect(res.count).toBe(1);
    expect(res.level).toBeCloseTo(0.8, 2);
  });

  it("never maps unknown or unavailable occupancy sensors to clear", () => {
    expect(
      resolveRoomOccupancy(BASE_ROOM, {
        "binary_sensor.occ_1": { entity_id: "binary_sensor.occ_1", state: "unknown", attributes: {} },
        "binary_sensor.occ_2": {
          entity_id: "binary_sensor.occ_2",
          state: "unavailable",
          attributes: {},
        },
      }),
    ).toBe("nodata");

    // If one is on and one is unknown, room is occupied
    expect(
      resolveRoomOccupancy(BASE_ROOM, {
        "binary_sensor.occ_1": { entity_id: "binary_sensor.occ_1", state: "on", attributes: {} },
        "binary_sensor.occ_2": { entity_id: "binary_sensor.occ_2", state: "unknown", attributes: {} },
      }),
    ).toBe("occupied");

    // If one is off and one is unavailable, room is clear
    expect(
      resolveRoomOccupancy(BASE_ROOM, {
        "binary_sensor.occ_1": { entity_id: "binary_sensor.occ_1", state: "off", attributes: {} },
        "binary_sensor.occ_2": {
          entity_id: "binary_sensor.occ_2",
          state: "unavailable",
          attributes: {},
        },
      }),
    ).toBe("clear");
  });

  it("maps temperature and handles no-data states", () => {
    expect(
      resolveRoomTemperature(BASE_ROOM, {
        "sensor.room_temp": {
          entity_id: "sensor.room_temp",
          state: "70.4",
          attributes: { unit_of_measurement: "°F" },
        },
      }),
    ).toEqual({ kind: "ok", value: 70.4, unit: "°F" });

    expect(
      resolveRoomTemperature(BASE_ROOM, {
        "sensor.room_temp": { entity_id: "sensor.room_temp", state: "unavailable", attributes: {} },
      }),
    ).toEqual({ kind: "nodata" });

    expect(tempToRgb(60, [62, 77])).toEqual([70, 130, 255]);
    expect(tempToRgb(80, [62, 77])).toEqual([240, 100, 60]);
  });

  it("maps door, window, and garage openings including nodata", () => {
    const opening: OpeningConfig = {
      id: "door",
      name: "Front door",
      entity: "binary_sensor.door",
      segment: [
        [0, 0],
        [10, 0],
      ],
      kind: "door",
    };
    expect(
      resolveOpeningState(opening, {
        "binary_sensor.door": { entity_id: "binary_sensor.door", state: "on", attributes: {} },
      }),
    ).toBe("open");
    expect(
      resolveOpeningState(opening, {
        "binary_sensor.door": { entity_id: "binary_sensor.door", state: "off", attributes: {} },
      }),
    ).toBe("closed");
    expect(
      resolveOpeningState(opening, {
        "binary_sensor.door": {
          entity_id: "binary_sensor.door",
          state: "unavailable",
          attributes: {},
        },
      }),
    ).toBe("nodata");
  });

  it("shows vehicles only when present state matches and reports charging", () => {
    const vehicle: VehicleConfig = {
      id: "ev",
      name: "EV",
      at: [50, 50],
      present_entity: "device_tracker.ev",
      charging_entity: "binary_sensor.ev_charging",
    };
    expect(
      resolveVehicleState(vehicle, {
        "device_tracker.ev": { entity_id: "device_tracker.ev", state: "unknown", attributes: {} },
      }),
    ).toEqual({ present: false, charging: false });

    expect(
      resolveVehicleState(vehicle, {
        "device_tracker.ev": { entity_id: "device_tracker.ev", state: "home", attributes: {} },
        "binary_sensor.ev_charging": {
          entity_id: "binary_sensor.ev_charging",
          state: "on",
          attributes: {},
        },
      }),
    ).toEqual({ present: true, charging: true });
  });
});
