import { describe, expect, it } from "vitest";
import { buildWalls, createProjector, polygonCentroid, pointOnSegment } from "../src/geometry";
import type { RoomConfig } from "../src/types";

const SAMPLE_ROOMS: RoomConfig[] = [
  {
    id: "kitchen",
    name: "Kitchen",
    polygon: [
      [0, 0],
      [100, 0],
      [100, 100],
      [0, 100],
    ],
  },
  {
    id: "living",
    name: "Living",
    polygon: [
      [0, 100],
      [200, 100],
      [200, 200],
      [0, 200],
    ],
  },
  {
    id: "garage",
    name: "Garage",
    level: -1,
    polygon: [
      [0, 200],
      [100, 200],
      [100, 320],
      [0, 320],
    ],
  },
];

describe("geometry", () => {
  it("computes polygon centroid for a rectangle", () => {
    const [cx, cy] = polygonCentroid([
      [10, 20],
      [110, 20],
      [110, 80],
      [10, 80],
    ]);
    expect(cx).toBeCloseTo(60, 5);
    expect(cy).toBeCloseTo(50, 5);
  });

  it("detects collinear interior points on a segment", () => {
    expect(pointOnSegment([50, 0], [0, 0], [100, 0])).toBeCloseTo(0.5, 5);
    expect(pointOnSegment([0, 0], [0, 0], [100, 0])).toBeNull();
    expect(pointOnSegment([50, 5], [0, 0], [100, 0])).toBeNull();
  });

  it("projects elevated points upward (smaller screen y) when tilted", () => {
    const proj = createProjector(SAMPLE_ROOMS, { rotation: -9, tilt: 46, wall_height: 28 });
    const floorPt = proj.screen(50, 50, 0);
    const topPt = proj.screen(50, 50, 28);
    expect(topPt[1]).toBeLessThan(floorPt[1]);
    expect(proj.width).toBeCloseTo(400, 1);
    expect(proj.height).toBeGreaterThan(100);
  });

  it("splits shared walls, respects edge overrides, and cuts doorways", () => {
    const walls = buildWalls(
      SAMPLE_ROOMS,
      46,
      [{ rooms: ["kitchen", "living"], kind: "open" }],
      [],
      [
        [
          [120, 100],
          [160, 100],
        ],
      ],
      [],
    );
    const openEdges = walls.filter((w) => w.kind === "open");
    expect(openEdges).toHaveLength(1);
    expect(openEdges[0].rooms).toEqual(["kitchen", "living"]);

    // Top edge of living from x=100..200 was cut by doorway 120..160 into two segments
    const livingTopSegments = walls.filter(
      (w) => w.a[1] === 100 && w.b[1] === 100 && w.rooms.length === 1 && w.rooms[0] === "living",
    );
    expect(livingTopSegments).toHaveLength(2);

    // Panelled doors config also cuts openings cleanly out of walls
    const wallsWithDoors = buildWalls(
      SAMPLE_ROOMS,
      46,
      [],
      [],
      [],
      [],
      [{ segment: [[120, 100], [160, 100]], style: "double" }],
    );
    const doorCutSegments = wallsWithDoors.filter(
      (w) => w.a[1] === 100 && w.b[1] === 100 && w.rooms.length === 1 && w.rooms[0] === "living",
    );
    expect(doorCutSegments).toHaveLength(2);

    // Shared edge between living (level 0) and garage (level -1) spans from -46 to 0
    const dropWall = walls.find(
      (w) => w.rooms.includes("living") && w.rooms.includes("garage"),
    );
    expect(dropWall).toBeDefined();
    expect(dropWall?.zlo).toBe(-46);
    expect(dropWall?.zhiBase).toBe(0);
  });
});
