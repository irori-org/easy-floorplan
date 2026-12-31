import type { EditorLayerVisibilitySetting } from "./types";

/** Remove default visible/unlocked flags and empty entries across floors, preserving other settings. */
export function cleanupLayerConfigurations<T extends Record<string, Record<string, object>>>(
  layers: T | undefined,
): T | undefined {
  if (!layers || typeof layers !== "object") return layers;
  const cleanedLayers: Record<string, Record<string, unknown>> = {};
  for (const [floorId, floorLayers] of Object.entries(layers)) {
    if (!floorLayers || typeof floorLayers !== "object" || Array.isArray(floorLayers)) {
      cleanedLayers[floorId] = floorLayers as Record<string, unknown>;
      continue;
    }
    const remaining: Record<string, unknown> = {};
    for (const [layerId, setting] of Object.entries(floorLayers)) {
      if (!setting || typeof setting !== "object" || Array.isArray(setting)) {
        remaining[layerId] = setting;
        continue;
      }
      const cleanedSetting = { ...(setting as Record<string, unknown>) };
      if (cleanedSetting.visible === true) delete cleanedSetting.visible;
      if (cleanedSetting.locked === false) delete cleanedSetting.locked;
      if (Object.keys(cleanedSetting).length) remaining[layerId] = cleanedSetting;
    }
    if (Object.keys(remaining).length) cleanedLayers[floorId] = remaining;
  }

  // Keep the original reference when cleanup removed nothing, so callers can
  // avoid treating a no-op layer update as a config change.
  if (Object.keys(layers).length > 0
    && Object.keys(cleanedLayers).length === Object.keys(layers).length
    && Object.keys(cleanedLayers).every((floorId) => {
      const originalFloor = layers[floorId];
      const cleanedFloor = cleanedLayers[floorId];
      return originalFloor && cleanedFloor
        && Object.keys(cleanedFloor).length === Object.keys(originalFloor).length
        && Object.keys(cleanedFloor).every((layerId) => {
          const original = originalFloor[layerId];
          const cleaned = cleanedFloor[layerId];
          if (!original || !cleaned) return false;
          const originalSettings = original as Record<string, unknown>;
          const cleanedSettings = cleaned as Record<string, unknown>;
          return Object.keys(cleanedSettings).length === Object.keys(originalSettings).length
            && Object.keys(cleanedSettings).every((key) => cleanedSettings[key] === originalSettings[key]);
        });
    })) return layers;
  return Object.keys(cleanedLayers).length ? cleanedLayers as T : undefined;
}

/** Apply one visibility/lock change to existing layer IDs on one floor, then elide defaults. */
export function updateLayerConfigurations<T extends Record<string, Record<string, object>>>(
  layers: T,
  floorId: string,
  requestedLayerIds: readonly string[],
  existingLayerIds: readonly string[],
  property: "visible" | "locked",
  value: boolean,
): T | undefined {
  const existing = new Set(existingLayerIds);
  const layerIds = [...new Set(requestedLayerIds)].filter((id) => existing.has(id));
  if (!layerIds.length) return cleanupLayerConfigurations(layers);

  const next = {
    ...layers,
    [floorId]: { ...(layers[floorId] ?? {}) },
  } as T;
  for (const layerId of layerIds) {
    const floorLayers = next[floorId] as Record<string, object>;
    const current = floorLayers[layerId] as Record<string, unknown> | undefined;
    floorLayers[layerId] = { ...current, [property]: value };
  }
  return cleanupLayerConfigurations(next);
}

/** Deduplicate candidate layers and report the locked and non-interactive targets independently. */
export function blockedLayerTargets(
  layerIds: readonly string[],
  isLocked: (layerId: string) => boolean,
  isInteractive: (layerId: string) => boolean,
): { locked: string[]; hidden: string[] } {
  const locked = new Set<string>();
  const hidden = new Set<string>();
  for (const layerId of new Set(layerIds)) {
    if (isLocked(layerId)) locked.add(layerId);
    if (!isInteractive(layerId)) hidden.add(layerId);
  }
  return { locked: [...locked], hidden: [...hidden] };
}

/** Top-level categories shared by editor controls and persisted visibility options. */
export const EDITOR_LAYER_GROUPS = ["structure", "devices", "objects", "annotations"] as const;
export type EditorLayerGroup = typeof EDITOR_LAYER_GROUPS[number];
/** Opacity used for hidden layers when a group has no explicit setting. */
export const DEFAULT_LAYER_OPACITY = 0.1;
/** Hidden content stays rendered unless a group explicitly opts into exclusion. */
export const DEFAULT_LAYER_EXCLUDE = false;
/** Default hidden-layer display policy for each built-in category. */
export const DEFAULT_LAYER_VISIBILITY: Readonly<Record<EditorLayerGroup, Required<Pick<EditorLayerVisibilitySetting, "opacity" | "exclude">>>> = {
  structure: { opacity: DEFAULT_LAYER_OPACITY, exclude: DEFAULT_LAYER_EXCLUDE },
  devices: { opacity: DEFAULT_LAYER_OPACITY, exclude: DEFAULT_LAYER_EXCLUDE },
  objects: { opacity: DEFAULT_LAYER_OPACITY, exclude: DEFAULT_LAYER_EXCLUDE },
  annotations: { opacity: DEFAULT_LAYER_OPACITY, exclude: DEFAULT_LAYER_EXCLUDE },
};

/** Fill built-in defaults while retaining supplied and unknown category settings. */
export function normalizeLayerVisibility(
  visibility: Record<string, EditorLayerVisibilitySetting> | undefined,
): Record<string, Required<Pick<EditorLayerVisibilitySetting, "opacity" | "exclude">>> {
  const result = {} as Record<string, Required<Pick<EditorLayerVisibilitySetting, "opacity" | "exclude">>>;
  for (const group of EDITOR_LAYER_GROUPS) {
    const current = visibility?.[group];
    result[group] = {
      opacity: current?.opacity ?? DEFAULT_LAYER_VISIBILITY[group].opacity,
      exclude: current?.exclude ?? DEFAULT_LAYER_VISIBILITY[group].exclude,
    };
  }
  for (const [group, current] of Object.entries(visibility ?? {})) {
    if (!(EDITOR_LAYER_GROUPS as readonly string[]).includes(group)) result[group] = { opacity: current.opacity ?? DEFAULT_LAYER_OPACITY, exclude: current.exclude ?? false };
  }
  return result;
}

/** Resolve effective visibility: shown content is full-opacity and interactive; hidden content is ghosted or excluded. */
export function resolveLayerVisibility(
  setting: EditorLayerVisibilitySetting | undefined,
  groupVisible = true,
  layerVisible = true,
): { exclude: boolean; opacity: number; rendered: boolean; interactive: boolean; visible: boolean; configuredOpacity: number } {
    const configuredOpacity = Math.max(0, Math.min(1, Number.isFinite(setting?.opacity) ? setting!.opacity! :DEFAULT_LAYER_OPACITY));
  const exclude = setting?.exclude === true;
  const visible = groupVisible && layerVisible;
  // Exclusion changes rendering only while the combined group/layer state is
  // hidden; otherwise even an excluded category is rendered normally.
  const rendered = visible || !exclude;
  // Keep configured zero for the UI/YAML, but give hidden geometry a minimal
  // SVG contribution because wall and opening shapes also feed scene effects.
  const effectiveOpacity = visible ? 1 : configuredOpacity === 0 ? 0.01 : configuredOpacity;
  return { exclude, opacity: rendered ? effectiveOpacity : 0, configuredOpacity, rendered, interactive: rendered && visible, visible };
}

/** Map built-in layer IDs to their parent category; device sublayers share `devices`. */
export function layerGroupForId(layerId: string): EditorLayerGroup {
  if (layerId.startsWith("device:")) return "devices";
  if (["walls", "openings", "roofs", "areas"].includes(layerId)) return "structure";
  if (["furniture", "trackers"].includes(layerId)) return "objects";
  return "annotations";
}