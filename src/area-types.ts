import type { FloorplanCardConfig } from "./types";

export interface FloorplanSource {
  /** Dashboard URL path; omit for the default dashboard. */
  dashboard?: string;
  /** View path, or numeric index for a view without a path. */
  view: string;
  /** Zero-based index among original floorplan cards in the view. */
  card_index?: number;
  /** Optional source floor; omit to share all floors. */
  floor_id?: string;
  /** Floorplan room ID, not a Home Assistant area ID. */
  planArea?: string;
  /** @deprecated Preview alias; migrated by the editor. */
  area_id?: string;
}

export interface AreaFloorplanCardConfig extends Partial<FloorplanCardConfig> {
  type: string;
  source: FloorplanSource;
  areaOffset?: { device?: number; furniture?: number };
}

/** Read old dashboard YAML without confusing plan rooms with HA areas. */
export const sourcePlanArea = (source?: FloorplanSource): string | undefined =>
  source?.planArea ?? source?.area_id;

export function migratePlanArea<T extends AreaFloorplanCardConfig>(config: T): T {
  if (!config.source || !("area_id" in config.source)) return config;
  const { area_id, ...source } = config.source;
  return { ...config, source: { ...source,
    ...(source.planArea == null && area_id != null ? { planArea: area_id } : {}),
  } };
}
