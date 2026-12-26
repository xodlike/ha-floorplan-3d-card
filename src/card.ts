import {
  buildWalls,
  createProjector,
  DEFAULT_VIEW,
  type Projector,
  type WallSegment,
} from "./geometry";
import { resolveIconPath } from "./icons";
import { filterLightToggleEntities, TapHoldController } from "./interaction";
import { renderFloorplanSvg } from "./render";
import { collectReferencedEntities } from "./state";
import type {
  ActionConfig,
  Floorplan3DConfig,
  HomeAssistant,
  LayerName,
  RoomConfig,
} from "./types";

let cardCounter = 0;

function svgIcon(name: string): string {
  const path = resolveIconPath(name) ?? "";
  return `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="${path}"/></svg>`;
}

const LEGENDS: Record<LayerName, string> = {
  lights:
    '<span><i style="background:rgb(255,196,100)"></i>Light on</span>' +
    '<span><i style="background:var(--fp-accent);opacity:0.65"></i>Occupied</span>' +
    '<span><i style="background:repeating-linear-gradient(45deg,var(--fp-nodata) 0 2px,transparent 2px 5px)"></i>No data</span>',
  temp:
    '<span><i style="background:rgb(70,130,255)"></i>Cool</span>' +
    '<span><i style="background:rgb(110,200,120)"></i>Mid</span>' +
    '<span><i style="background:rgb(240,100,60)"></i>Warm</span>' +
    '<span><i style="background:repeating-linear-gradient(45deg,var(--fp-nodata) 0 2px,transparent 2px 5px)"></i>No data</span>',
  security:
    '<span><i style="background:var(--fp-ok)"></i>Closed</span>' +
    '<span><i style="background:var(--fp-warn)"></i>Open</span>' +
    '<span><i style="background:var(--fp-nodata)"></i>No data</span>',
};

export class Floorplan3DCard extends HTMLElement {
  private _root: ShadowRoot;
  private _config?: Floorplan3DConfig;
  private _hass?: HomeAssistant;
  private _walls: WallSegment[] = [];
  private _projector?: Projector;
  private _entities: string[] = [];
  private _lastSig = "";
  private _layer: LayerName = "lights";
  private _uid: string;
  private _tapHold: TapHoldController;
  private _shellBuilt = false;
  private _toastTimer: ReturnType<typeof setTimeout> | null = null;

  constructor() {
    super();
    this._uid = `fp${++cardCounter}`;
    this._root = this.attachShadow({ mode: "open" });
    this._tapHold = new TapHoldController({
      onTap: (roomId) => this._handleTap(roomId),
      onHold: (roomId) => this._handleHold(roomId),
      onPressChange: (roomId, pressing) => {
        const el = this._root.querySelector(`[data-room="${CSS.escape(roomId)}"]`);
        el?.classList.toggle("pressing", pressing);
      },
    });
  }

  static getConfigElement(): HTMLElement {
    return document.createElement("floorplan-3d-card-editor");
  }

  static getStubConfig(): Floorplan3DConfig {
    return {
      type: "custom:floorplan-3d-card",
      view: { ...DEFAULT_VIEW },
      default_layer: "lights",
      show_legend: true,
      rooms: [
        {
          id: "living",
          name: "Living Room",
          icon: "mdi:sofa",
          polygon: [
            [0, 140],
            [240, 140],
            [240, 280],
            [0, 280],
          ],
          lights: [],
        },
        {
          id: "kitchen",
          name: "Kitchen",
          icon: "mdi:stove",
          polygon: [
            [0, 0],
            [140, 0],
            [140, 140],
            [0, 140],
          ],
          lights: [],
        },
        {
          id: "bedroom",
          name: "Bedroom",
          icon: "mdi:bed",
          polygon: [
            [140, 0],
            [280, 0],
            [280, 140],
            [140, 140],
          ],
          lights: [],
        },
      ],
      edges: [{ rooms: ["kitchen", "living"], kind: "open" }],
    };
  }

  setConfig(config: Floorplan3DConfig): void {
    if (!config || !Array.isArray(config.rooms) || config.rooms.length === 0) {
      throw new Error("floorplan-3d-card: 'rooms' must be a non-empty array");
    }
    this._config = config;
    const view = { ...DEFAULT_VIEW, ...config.view };
    this._walls = buildWalls(
      config.rooms,
      view.lower_offset,
      config.edges ?? [],
      config.segment_overrides ?? [],
      config.doorways ?? [],
      config.openings ?? [],
    );
    this._projector = createProjector(config.rooms, view);
    this._entities = collectReferencedEntities(config);
    this._layer = config.default_layer ?? "lights";
    this._lastSig = "";
    this._shellBuilt = false;
    this._render();
  }

  set hass(hass: HomeAssistant) {
    this._hass = hass;
    if (!this._config) return;
    const sig = this._computeStateSignature(hass);
    if (sig === this._lastSig) return;
    this._lastSig = sig;
    this._renderPlan();
  }

  getCardSize(): number {
    return 6;
  }

  getGridOptions(): { rows: number; columns: number; min_rows: number; min_columns: number } {
    return { rows: 6, columns: 12, min_rows: 4, min_columns: 6 };
  }

  disconnectedCallback(): void {
    this._tapHold.cancel();
    if (this._toastTimer !== null) {
      clearTimeout(this._toastTimer);
      this._toastTimer = null;
    }
  }

  private _isDark(): boolean {
    if (this._hass?.themes && typeof this._hass.themes.darkMode === "boolean") {
      return this._hass.themes.darkMode;
    }
    return window.matchMedia?.("(prefers-color-scheme: dark)").matches ?? false;
  }

  private _computeStateSignature(hass: HomeAssistant): string {
    const parts: string[] = [this._isDark() ? "d" : "l", this._layer];
    for (const id of this._entities) {
      const e = hass.states[id];
      if (!e) {
        parts.push(`${id}:-`);
      } else {
        const b = e.attributes.brightness ?? "";
        const rgb = Array.isArray(e.attributes.rgb_color) ? e.attributes.rgb_color.join(",") : "";
        parts.push(`${id}:${e.state}:${b}:${rgb}`);
      }
    }
    return parts.join("|");
  }

  private _render(): void {
    if (!this._config) return;
    if (!this._shellBuilt) {
      this._buildShell();
      this._shellBuilt = true;
    }
    this._renderPlan();
  }

  private _buildShell(): void {
    const title = this._config?.title;
    const showLegend = this._config?.show_legend !== false;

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
        ${title ? `<div class="title">${title}</div>` : ""}
        <div class="seg" role="group" aria-label="Floor plan layer">
          <button type="button" data-layer="lights" aria-pressed="true">${svgIcon("mdi:lightbulb")}Lights</button>
          <button type="button" data-layer="temp" aria-pressed="false">${svgIcon("mdi:thermometer")}Temp</button>
          <button type="button" data-layer="security" aria-pressed="false">${svgIcon("mdi:shield-home")}Security</button>
        </div>
        <div class="plan-host"></div>
        ${showLegend ? `<div class="legend"></div>` : ""}
        <div class="toast" role="status" aria-live="polite"></div>
      </ha-card>
    `;

    this._root.querySelectorAll<HTMLButtonElement>(".seg button").forEach((btn) => {
      btn.addEventListener("click", () => {
        const next = btn.dataset.layer as LayerName | undefined;
        if (!next || next === this._layer) return;
        this._layer = next;
        this._lastSig = "";
        this._renderPlan();
      });
    });

    const host = this._root.querySelector<HTMLElement>(".plan-host");
    if (host) {
      host.addEventListener("pointerdown", (e) => {
        if (e.button !== 0 && e.pointerType === "mouse") return;
        const g = (e.target as Element | null)?.closest<SVGElement>(".room");
        if (!g?.dataset.room) return;
        this._tapHold.pointerDown(g.dataset.room, e.clientX, e.clientY);
      });
      host.addEventListener("pointermove", (e) => {
        this._tapHold.pointerMove(e.clientX, e.clientY);
      });
      host.addEventListener("pointerup", () => {
        this._tapHold.pointerUp();
      });
      host.addEventListener("pointercancel", () => {
        this._tapHold.cancel();
      });
      host.addEventListener("contextmenu", (e) => {
        if ((e.target as Element | null)?.closest(".room")) e.preventDefault();
      });
      host.addEventListener("keydown", (e) => {
        const g = (e.target as Element | null)?.closest<SVGElement>(".room");
        if (!g?.dataset.room) return;
        if (e.key === "Enter" || e.key === " ") {
          e.preventDefault();
          this._handleTap(g.dataset.room);
        } else if (e.key === "l" || e.key === "L") {
          e.preventDefault();
          this._handleHold(g.dataset.room);
        }
      });
    }
  }

  private _renderPlan(): void {
    if (!this._config || !this._projector) return;
    const dark = this._isDark();
    this.toggleAttribute("data-dark", dark);

    this._root.querySelectorAll<HTMLButtonElement>(".seg button").forEach((b) => {
      b.setAttribute("aria-pressed", String(b.dataset.layer === this._layer));
    });

    const host = this._root.querySelector(".plan-host");
    if (host) {
      host.innerHTML = renderFloorplanSvg({
        config: this._config,
        states: this._hass?.states ?? {},
        layer: this._layer,
        projector: this._projector,
        walls: this._walls,
        darkMode: dark,
        uid: this._uid,
      });
    }

    const legend = this._root.querySelector(".legend");
    if (legend) {
      legend.innerHTML = LEGENDS[this._layer];
    }
  }

  private _findRoom(roomId: string): RoomConfig | undefined {
    return this._config?.rooms.find((r) => r.id === roomId);
  }

  private _handleTap(roomId: string): void {
    const room = this._findRoom(roomId);
    if (!room) return;
    if (room.tap_action) {
      this._executeAction(room.tap_action, room);
      return;
    }
    // Default tap: navigate to #<room.id> (for Bubble Card pop-ups)
    this._navigate(`#${room.id}`);
  }

  private _handleHold(roomId: string): void {
    const room = this._findRoom(roomId);
    if (!room) return;
    if (room.hold_action) {
      this._executeAction(room.hold_action, room);
      return;
    }
    this._toggleRoomLights(room);
  }

  private _toggleRoomLights(room: RoomConfig): void {
    if (!this._hass) return;
    const entities = filterLightToggleEntities(room.lights);
    if (entities.length === 0) {
      this._showToast(`${room.name}: no lights`);
      return;
    }

    const anyOn = entities.some((id) => this._hass?.states[id]?.state === "on");
    const service = anyOn ? "turn_off" : "turn_on";
    void this._hass.callService("homeassistant", service, { entity_id: entities });

    if (typeof navigator !== "undefined" && typeof navigator.vibrate === "function") {
      navigator.vibrate(30);
    }
    this._showToast(`${room.name} lights ${anyOn ? "off" : "on"}`);
  }

  private _executeAction(action: ActionConfig, room: RoomConfig): void {
    switch (action.action) {
      case "none":
        return;
      case "navigate":
        if (action.navigation_path) this._navigate(action.navigation_path);
        return;
      case "more-info": {
        const entityId = action.entity ?? room.lights?.[0] ?? room.temperature;
        if (!entityId) return;
        this.dispatchEvent(
          new CustomEvent("hass-more-info", {
            detail: { entityId },
            bubbles: true,
            composed: true,
          }),
        );
        return;
      }
      case "toggle":
        this._toggleRoomLights(room);
        return;
      case "call-service":
      case "perform-action": {
        if (!this._hass) return;
        const raw = action.perform_action ?? action.service;
        if (!raw || !raw.includes(".")) return;
        const [domain, service] = raw.split(".", 2);
        void this._hass.callService(
          domain,
          service,
          action.data ?? action.service_data,
          action.target,
        );
        return;
      }
    }
  }

  private _navigate(path: string): void {
    if (path.startsWith("#")) {
      window.history.pushState(null, "", path);
      window.dispatchEvent(new Event("location-changed"));
      window.dispatchEvent(new HashChangeEvent("hashchange"));
      return;
    }
    window.history.pushState(null, "", path);
    window.dispatchEvent(new Event("location-changed"));
  }

  private _showToast(msg: string): void {
    const el = this._root.querySelector(".toast");
    if (!el) return;
    el.textContent = msg;
    el.classList.add("show");
    if (this._toastTimer !== null) clearTimeout(this._toastTimer);
    this._toastTimer = setTimeout(() => {
      el.classList.remove("show");
      this._toastTimer = null;
    }, 1400);
  }
}
