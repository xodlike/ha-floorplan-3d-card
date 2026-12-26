export interface TapHoldCallbacks {
  onTap: (roomId: string) => void;
  onHold: (roomId: string) => void;
  onPressChange?: (roomId: string, pressing: boolean) => void;
}

export interface TapHoldOptions {
  holdMs?: number;
  moveThresholdPx?: number;
}

export class TapHoldController {
  private readonly holdMs: number;
  private readonly moveThresholdPx: number;
  private readonly callbacks: TapHoldCallbacks;
  private timer: ReturnType<typeof setTimeout> | null = null;
  private activeRoom: string | null = null;
  private startX = 0;
  private startY = 0;
  private didHold = false;

  constructor(callbacks: TapHoldCallbacks, options: TapHoldOptions = {}) {
    this.callbacks = callbacks;
    this.holdMs = options.holdMs ?? 500;
    this.moveThresholdPx = options.moveThresholdPx ?? 10;
  }

  pointerDown(roomId: string, clientX: number, clientY: number): void {
    this.cancel();
    this.activeRoom = roomId;
    this.startX = clientX;
    this.startY = clientY;
    this.didHold = false;
    this.callbacks.onPressChange?.(roomId, true);

    this.timer = setTimeout(() => {
      this.timer = null;
      if (!this.activeRoom) return;
      const target = this.activeRoom;
      this.didHold = true;
      this.callbacks.onPressChange?.(target, false);
      this.callbacks.onHold(target);
    }, this.holdMs);
  }

  pointerMove(clientX: number, clientY: number): void {
    if (!this.activeRoom || !this.timer) return;
    const dist = Math.hypot(clientX - this.startX, clientY - this.startY);
    if (dist > this.moveThresholdPx) {
      this.cancel();
    }
  }

  pointerUp(): void {
    const target = this.activeRoom;
    const held = this.didHold;
    this.cancel();
    if (target && !held) {
      this.callbacks.onTap(target);
    }
  }

  cancel(): void {
    if (this.timer !== null) {
      clearTimeout(this.timer);
      this.timer = null;
    }
    if (this.activeRoom !== null) {
      this.callbacks.onPressChange?.(this.activeRoom, false);
      this.activeRoom = null;
    }
    this.didHold = false;
  }
}

/**
 * Filters a room's light entities so hold-to-toggle only ever affects light/switch entities,
 * never locks, covers, climate, or vehicles.
 */
export function filterLightToggleEntities(entities: string[] = []): string[] {
  return entities.filter((id) => id.startsWith("light.") || id.startsWith("switch."));
}
