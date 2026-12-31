import { describe, expect, it } from "vitest";
import { blockedLayerTargets, cleanupLayerConfigurations, layerGroupForId, normalizeLayerVisibility, resolveLayerVisibility, updateLayerConfigurations } from "./editor-layers";
import { newPlanConfig } from "./types";

// Verify the global hidden-layer policy separately from per-floor visibility and lock state.
describe("layer visibility configuration", () => {
  // New plans opt into the ghost-layer defaults without changing existing-plan normalization.
  it("initializes new plans with all four ghost groups", () => {
    expect(newPlanConfig().editor?.layers_options?.visibility).toEqual({
      structure: { opacity: 0.1, exclude: false },
      devices: { opacity: 0.1, exclude: false },
      objects: { opacity: 0.1, exclude: false },
      annotations: { opacity: 0.1, exclude: false },
    });
  });
  // Partial YAML settings should inherit defaults only for omitted values.
  it("fills missing groups and properties while preserving supplied values", () => {
    expect(normalizeLayerVisibility({
      structure: { opacity: 0.65, exclude: true },
      devices: { opacity: 0.8 },
    })).toEqual({
      structure: { opacity: 0.65, exclude: true },
      devices: { opacity: 0.8, exclude: false },
      objects: { opacity: 0.1, exclude: false },
      annotations: { opacity: 0.1, exclude: false },
    });
  });
  // Either a hidden parent or hidden child dims content and disables interaction.
  it("renders visible layers at full opacity and hidden layers at the stored group opacity", () => {
    expect(resolveLayerVisibility({ opacity: 0.35 }, true, true)).toMatchObject({ opacity: 1, interactive: true });
    expect(resolveLayerVisibility({ opacity: 0.35 }, false, true)).toMatchObject({ opacity: 0.35, interactive: false });
    expect(resolveLayerVisibility({ opacity: 0.35 }, true, false)).toMatchObject({ opacity: 0.35, interactive: false });
  });
  // Preserve the user's zero setting while avoiding zero-opacity geometry that breaks scene effects.
  it("keeps stored zero opacity while using 0.01 for effective rendering", () => {
    const config = normalizeLayerVisibility({ objects: { opacity: 0 } });
    expect(config.objects.opacity).toBe(0);
    expect(resolveLayerVisibility(config.objects, false).opacity).toBe(0.01);
  });
  // Older or hand-written configs still receive a complete policy for the panel.
  it("fills default settings when global visibility settings are absent", () => {
    expect(normalizeLayerVisibility(undefined)).toEqual({
      structure: { opacity: 0.1, exclude: false },
      devices: { opacity: 0.1, exclude: false },
      objects: { opacity: 0.1, exclude: false },
      annotations: { opacity: 0.1, exclude: false },
    });
  });
  // Child IDs resolve through their parent category to use its hidden opacity.
  it("applies group opacity consistently to child layer identifiers", () => {
    const groups = normalizeLayerVisibility({ objects: { opacity: 0.4 } });
    for (const child of ["furniture", "trackers"]) {
      const parent = groups[layerGroupForId(child)];
      expect(resolveLayerVisibility(parent, false, true).opacity).toBe(0.4);
    }
  });
  // Exclusion removes only hidden content; otherwise opacity controls ghosting, including configured zero.
  it("uses exclusion only while hidden and opacity only when exclusion is disabled", () => {
    expect(resolveLayerVisibility({ opacity: 0.9, exclude: true }, true)).toMatchObject({ rendered: true, interactive: true, opacity: 1 });
    expect(resolveLayerVisibility({ opacity: 0.9, exclude: true }, false)).toMatchObject({ rendered: false, interactive: false, opacity: 0 });
    expect(resolveLayerVisibility({ opacity: 0, exclude: false }, false)).toMatchObject({ rendered: true, interactive: false, opacity: 0.01, configuredOpacity: 0 });
  });
});

// Persist only non-default per-floor visibility and lock overrides.
describe("cleanupLayerConfigurations", () => {
  // Remove default flags and empty entries while retaining explicit non-default state.
  it("removes default values and entries while preserving non-default settings", () => {
    const layers = {
      floor_main: {
        walls: { visible: true, locked: false },
        furniture: { visible: false, locked: false },
        lighting: { visible: true, locked: true },
      },
    };
    expect(cleanupLayerConfigurations(layers)).toEqual({
      floor_main: {
        furniture: { visible: false },
        lighting: { locked: true },
      },
    });
  });
  // An empty result has no configuration payload to persist.
  it("removes empty floors and returns undefined when no layer settings remain", () => {
    expect(cleanupLayerConfigurations({
      floor_main: { walls: { visible: true, locked: false } },
      floor_upper: { furniture: { visible: true } },
    })).toBeUndefined();
    expect(cleanupLayerConfigurations({})).toBeUndefined();
  });
  // Cleanup applies across floors, preserves custom keys, and does not mutate its input.
  it("cleans every floor and keeps partial or non-default settings", () => {
    const layers = {
      ground: {
        empty: {},
        doors: { visible: false },
        furniture: { locked: true },
      },
      upper: {
        labels: { custom: "preserved" },
        walls: { visible: true },
      },
    };
    const cleaned = cleanupLayerConfigurations(layers)!;
    expect(cleaned).toEqual({
      ground: { doors: { visible: false }, furniture: { locked: true } },
      upper: { labels: { custom: "preserved" } },
    });
    expect(layers.ground).toEqual({
      empty: {}, doors: { visible: false }, furniture: { locked: true },
    });
  });
  // Missing layer state stays absent instead of creating an empty map.
  it("leaves missing layer configurations undefined", () => {
    expect(cleanupLayerConfigurations(undefined)).toBeUndefined();
  });
  // Group actions only write entries for child layers currently present on that floor.
  it("applies group operations only to element types present on the floor", () => {
    const updated = updateLayerConfigurations(
      {},
      "ground",
      ["furniture", "trackers"], // IDs requested by the group control
      ["furniture"], // only furniture exists on this floor
      "locked",
      true,
    );

    expect(updated).toEqual({ ground: { furniture: { locked: true } } });
  });
  // A request with no existing targets is a no-op and retains the original config reference.
  it("does not add entries for absent element types", () => {
    const layers = { upstairs: { walls: { visible: false } } };
    const updated = updateLayerConfigurations(
      layers, "ground", ["device:camera", "trackers"], ["furniture"], "visible", false,
    );

    expect(updated).toBe(layers);
  });
  // Restoring visible/unlocked defaults removes those fields and then empty layer/floor entries.
  it("cleans properties when an operation restores the default state", () => {
    const layers = { ground: { walls: { visible: false, locked: true } } };
    const hiddenReset = updateLayerConfigurations(layers, "ground", ["walls"], ["walls"], "visible", true);
    expect(hiddenReset).toEqual({ ground: { walls: { locked: true } } });

    const unlockedReset = updateLayerConfigurations(
      hiddenReset!, "ground", ["walls"], ["walls"], "locked", false,
    );
    expect(unlockedReset).toBeUndefined();
  });
  // Updating one floor keeps other floors and custom layer fields intact without mutating the source.
  it("preserves unrelated floors and custom layer settings", () => {
    const layers = {
      ground: { furniture: { custom: "keep", visible: false } },
      upstairs: { walls: { locked: true } },
    };
    const updated = updateLayerConfigurations(
      layers, "ground", ["furniture"], ["furniture"], "locked", true,
    );

    expect(updated).toEqual({
      ground: { furniture: { custom: "keep", visible: false, locked: true } },
      upstairs: { walls: { locked: true } },
    });
    expect(layers.ground.furniture).toEqual({ custom: "keep", visible: false });
  });
});

// Clipboard validation aggregates distinct targets so callers can reject a paste with useful reasons.
describe("paste layer validation", () => {
  // A paste with no blocked targets is allowed.
  it("allows a complete paste when every target layer is visible and unlocked", () => {
    expect(blockedLayerTargets(
      ["walls", "furniture"],
      () => false,
      () => true,
    )).toEqual({ locked: [], hidden: [] });
  });
  // Duplicate clipboard elements in one locked layer yield one locked layer result.
  it("rejects all targets and lists each distinct locked layer once", () => {
    expect(blockedLayerTargets(
      ["walls", "furniture", "walls"],
      (layer) => layer === "furniture",
      () => true,
    )).toEqual({ locked: ["furniture"], hidden: [] });
  });
  // Lock and hidden reasons can apply to different target layers in the same paste.
  it("rejects hidden layers and reports mixed locked and hidden targets", () => {
    expect(blockedLayerTargets(
      ["walls", "furniture", "trackers"],
      (layer) => layer === "walls",
      (layer) => layer !== "trackers",
    )).toEqual({ locked: ["walls"], hidden: ["trackers"] });
  });
  // A single target may appear in both result lists when it is hidden and locked.
  it("deduplicates a layer that is both locked and hidden", () => {
    expect(blockedLayerTargets(
      ["walls", "walls"],
      () => true,
      () => false,
    )).toEqual({ locked: ["walls"], hidden: ["walls"] });
  });
});
