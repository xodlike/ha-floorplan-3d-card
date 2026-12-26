export type Point2D = [number, number];
export type Point3D = [number, number, number];
export type Segment2D = [Point2D, Point2D];

export type LayerName = "lights" | "temp" | "security";
export type EdgeKind = "wall" | "low" | "open" | "rail";
export type OpeningKind = "door" | "window" | "garage";

export interface ViewConfig {
  rotation?: number;
  tilt?: number;
  wall_height?: number;
  lower_offset?: number;
}

export interface ActionConfig {
  action: "navigate" | "more-info" | "toggle" | "call-service" | "perform-action" | "none";
  navigation_path?: string;
  entity?: string;
  service?: string;
  perform_action?: string;
  data?: Record<string, unknown>;
  service_data?: Record<string, unknown>;
  target?: Record<string, unknown>;
}

export interface LightZoneConfig {
  id: string;
  at: Point2D;
  radius?: number;
  lights: string[];
}

export interface RoomConfig {
  id: string;
  name: string;
  polygon: Point2D[];
  level?: number;
  lights?: string[];
  light_zones?: LightZoneConfig[];
  occupancy?: string[];
  temperature?: string;
  icon?: string;
  small?: boolean;
  utility?: boolean;
  outdoor?: boolean;
  stairs?: boolean;
  no_label?: boolean;
  label?: string;
  label_at?: Point2D;
  tap_action?: ActionConfig;
  hold_action?: ActionConfig;
}

export interface EdgeOverrideConfig {
  rooms: [string, string];
  kind: EdgeKind;
}

export interface SegmentOverrideConfig {
  a: Point2D;
  b: Point2D;
  kind: EdgeKind;
}

export interface DoorConfig {
  segment: Segment2D;
  style?: "single" | "double";
  color?: string;
  level?: number;
}

export interface WindowConfig {
  segment: Segment2D;
  level?: number;
  sill?: number;
  top?: number;
  panes?: number;
}

export interface OpeningConfig {
  id: string;
  name: string;
  entity: string;
  segment: Segment2D;
  kind: OpeningKind;
  level?: number;
}

export interface VehicleConfig {
  id: string;
  name: string;
  at: Point2D;
  present_entity: string;
  present_state?: string;
  charging_entity?: string;
  level?: number;
  width?: number;
  length?: number;
  color?: string;
  body_style?: "suv" | "sedan";
  facing?: "north" | "south";
}

export interface Floorplan3DConfig {
  type: string;
  title?: string;
  view?: ViewConfig;
  default_layer?: LayerName;
  show_legend?: boolean;
  temp_range?: [number, number];
  rooms: RoomConfig[];
  edges?: EdgeOverrideConfig[];
  segment_overrides?: SegmentOverrideConfig[];
  doorways?: Segment2D[];
  doors?: DoorConfig[];
  windows?: WindowConfig[];
  openings?: OpeningConfig[];
  vehicles?: VehicleConfig[];
}

export interface HassEntity {
  entity_id: string;
  state: string;
  attributes: Record<string, unknown>;
  last_changed?: string;
  last_updated?: string;
}

export interface HomeAssistant {
  states: Record<string, HassEntity | undefined>;
  callService(
    domain: string,
    service: string,
    serviceData?: Record<string, unknown>,
    target?: Record<string, unknown>,
  ): Promise<unknown>;
  themes?: {
    darkMode?: boolean;
  };
}
