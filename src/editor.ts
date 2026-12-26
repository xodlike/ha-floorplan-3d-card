import { DEFAULT_VIEW } from "./geometry";
import type { Floorplan3DConfig, LayerName } from "./types";

export class Floorplan3DCardEditor extends HTMLElement {
  private _config?: Floorplan3DConfig;
  private _root: ShadowRoot;

  constructor() {
    super();
    this._root = this.attachShadow({ mode: "open" });
  }

  setConfig(config: Floorplan3DConfig): void {
    this._config = config;
    this._render();
  }

  private _emit(next: Floorplan3DConfig): void {
    this._config = next;
    this.dispatchEvent(
      new CustomEvent("config-changed", {
        detail: { config: next },
        bubbles: true,
        composed: true,
      }),
    );
  }

  private _updateView(key: "rotation" | "tilt" | "wall_height" | "lower_offset", val: number): void {
    if (!this._config) return;
    this._emit({
      ...this._config,
      view: {
        ...DEFAULT_VIEW,
        ...this._config.view,
        [key]: val,
      },
    });
  }

  private _render(): void {
    if (!this._config) return;
    const view = { ...DEFAULT_VIEW, ...this._config.view };
    const defaultLayer: LayerName = this._config.default_layer ?? "lights";
    const showLegend = this._config.show_legend !== false;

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
          <input id="rot" type="range" min="-180" max="180" step="1" value="${view.rotation}" />
          <output id="rot-out">${view.rotation}°</output>
        </div>
        <div class="row">
          <label for="tilt">Tilt</label>
          <input id="tilt" type="range" min="20" max="70" step="1" value="${view.tilt}" />
          <output id="tilt-out">${view.tilt}°</output>
        </div>
        <div class="row">
          <label for="wall">Wall height</label>
          <input id="wall" type="range" min="10" max="60" step="1" value="${view.wall_height}" />
          <output id="wall-out">${view.wall_height}</output>
        </div>
        <div class="row">
          <label for="lower">Lower offset</label>
          <input id="lower" type="range" min="16" max="80" step="2" value="${view.lower_offset}" />
          <output id="lower-out">${view.lower_offset}</output>
        </div>
        <div class="field">
          <label for="layer">Default layer</label>
          <select id="layer">
            <option value="lights" ${defaultLayer === "lights" ? "selected" : ""}>Lights</option>
            <option value="temp" ${defaultLayer === "temp" ? "selected" : ""}>Temperature</option>
            <option value="security" ${defaultLayer === "security" ? "selected" : ""}>Security</option>
          </select>
        </div>
        <div class="field">
          <label for="legend">Show legend</label>
          <input id="legend" type="checkbox" ${showLegend ? "checked" : ""} />
        </div>
        <p class="hint">Edit rooms, openings, and vehicles in the YAML code editor.</p>
      </div>
    `;

    const bindRange = (
      id: string,
      outId: string,
      key: "rotation" | "tilt" | "wall_height" | "lower_offset",
      suffix: string,
    ) => {
      const inp = this._root.getElementById(id) as HTMLInputElement | null;
      const out = this._root.getElementById(outId);
      if (!inp || !out) return;
      inp.addEventListener("input", () => {
        out.textContent = `${inp.value}${suffix}`;
        this._updateView(key, Number(inp.value));
      });
    };

    bindRange("rot", "rot-out", "rotation", "°");
    bindRange("tilt", "tilt-out", "tilt", "°");
    bindRange("wall", "wall-out", "wall_height", "");
    bindRange("lower", "lower-out", "lower_offset", "");

    const titleEl = this._root.getElementById("title") as HTMLInputElement | null;
    titleEl?.addEventListener("change", () => {
      if (!this._config) return;
      const val = titleEl.value.trim();
      const next = { ...this._config };
      if (val) next.title = val;
      else delete next.title;
      this._emit(next);
    });

    const layerEl = this._root.getElementById("layer") as HTMLSelectElement | null;
    layerEl?.addEventListener("change", () => {
      if (!this._config) return;
      this._emit({ ...this._config, default_layer: layerEl.value as LayerName });
    });

    const legendEl = this._root.getElementById("legend") as HTMLInputElement | null;
    legendEl?.addEventListener("change", () => {
      if (!this._config) return;
      this._emit({ ...this._config, show_legend: legendEl.checked });
    });
  }
}
