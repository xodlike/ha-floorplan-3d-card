import { Floorplan3DCard } from "./card";
import { Floorplan3DCardEditor } from "./editor";

if (!customElements.get("floorplan-3d-card")) {
  customElements.define("floorplan-3d-card", Floorplan3DCard);
}
if (!customElements.get("floorplan-3d-card-editor")) {
  customElements.define("floorplan-3d-card-editor", Floorplan3DCardEditor);
}

interface CustomCardRegistration {
  type: string;
  name: string;
  description: string;
  preview?: boolean;
}

declare global {
  interface Window {
    customCards?: CustomCardRegistration[];
  }
}

window.customCards = window.customCards ?? [];
if (!window.customCards.some((c) => c.type === "floorplan-3d-card")) {
  window.customCards.push({
    type: "floorplan-3d-card",
    name: "Floorplan 3D Card",
    description: "Raised-wall SVG floor plan with lights, occupancy, temperature, and openings.",
    preview: true,
  });
}

export { Floorplan3DCard, Floorplan3DCardEditor };
