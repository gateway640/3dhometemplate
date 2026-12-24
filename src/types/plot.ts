export type PlotStatus = "available" | "sold";

export type PlotStructure =
  | "none"
  | "guest_house"
  | "under_construction";

export type PlotFacing =
  | "East"
  | "West"
  | "North"
  | "South"
  | "East & South"
  | "West & South"
  | "East & North"
  | "West & North"
  | "East & West";

export type PlotKind = "Regular" | "Corner" | "Irregular";

export type Point2D = [number, number]; // [x, z] where +x = East, +z = South (1 unit = 10 ft)

export interface PlotDimensions {
  n: number;
  e: number;
  s: number;
  w: number;
}

export interface PlotDefinition {
  id: string; // e.g. "1", "2A", "9", "61A", "90"
  numericOrder: number; // for sorting
  phase: "401-1,2" | "376";
  status: PlotStatus;
  areaSqYd: number;
  sizeLabel: string; // e.g. "50' × 30'"
  ratePerSqYd: number;
  roadWidthFt: number;
  facing: PlotFacing;
  kind: PlotKind;
  dimensions: PlotDimensions;
  structure: PlotStructure;
  constructionStage?: 1 | 2 | 3 | 4; // unique visual stage for the 4 construction plots
  polygon: Point2D[]; // CCW or CW closed ring (without duplicate last point)
  center: Point2D;
  bounds: {
    minX: number;
    maxX: number;
    minZ: number;
    maxZ: number;
    width: number;
    depth: number;
  };
  labelScale?: number;
}

export type FilterMode = "all" | "available" | "sold";
export type ViewMode = "3d" | "top";
export type LightingPreset = "morning" | "day" | "golden" | "evening";
export type GroundStyle = "countryside" | "maquette";
export type PlotStyle = "real_land" | "color_coded";
export type InfoModalTab = "videos" | "location" | "about" | "brochure";
export type FacingFilter = "all" | "East" | "West" | "North" | "South" | "Corner";

export interface PlotsApiResponse {
  source: "live-sheet" | "cached-snapshot";
  updatedAt: string;
  ratePerSqYd: number;
  statuses: Record<string, PlotStatus>;
  counts: {
    total: number;
    available: number;
    sold: number;
  };
}
