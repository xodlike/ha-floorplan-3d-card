import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { filterLightToggleEntities, TapHoldController } from "../src/interaction";

describe("TapHoldController", () => {
  beforeEach(() => {
    vi.useFakeTimers();
  });

  afterEach(() => {
    vi.useRealTimers();
  });

  it("fires onTap on short press", () => {
    const onTap = vi.fn();
    const onHold = vi.fn();
    const ctrl = new TapHoldController({ onTap, onHold }, { holdMs: 500 });

    ctrl.pointerDown("living", 100, 100);
    vi.advanceTimersByTime(200);
    ctrl.pointerUp();

    expect(onTap).toHaveBeenCalledWith("living");
    expect(onHold).not.toHaveBeenCalled();
  });

  it("fires onHold after holdMs and suppresses subsequent tap", () => {
    const onTap = vi.fn();
    const onHold = vi.fn();
    const ctrl = new TapHoldController({ onTap, onHold }, { holdMs: 500 });

    ctrl.pointerDown("kitchen", 100, 100);
    vi.advanceTimersByTime(500);
    ctrl.pointerUp();

    expect(onHold).toHaveBeenCalledWith("kitchen");
    expect(onTap).not.toHaveBeenCalled();
  });

  it("cancels tap and hold when pointer moves past scroll threshold", () => {
    const onTap = vi.fn();
    const onHold = vi.fn();
    const ctrl = new TapHoldController({ onTap, onHold }, { holdMs: 500, moveThresholdPx: 10 });

    ctrl.pointerDown("office", 100, 100);
    ctrl.pointerMove(100, 120);
    vi.advanceTimersByTime(600);
    ctrl.pointerUp();

    expect(onTap).not.toHaveBeenCalled();
    expect(onHold).not.toHaveBeenCalled();
  });

  it("restricts hold-to-toggle strictly to light and switch entities", () => {
    const filtered = filterLightToggleEntities([
      "light.living_main",
      "switch.sconce",
      "lock.front_door",
      "cover.garage_door",
      "climate.main",
    ]);
    expect(filtered).toEqual(["light.living_main", "switch.sconce"]);
  });
});
