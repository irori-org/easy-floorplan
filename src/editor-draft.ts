import { findCardEditDialog, type CardEditDialog } from "./editor-save";
import { validateYCoordinates } from "./config-coordinates";
import { configsEqual, type FloorplanCardConfig } from "./types";

const TYPE = "custom:easy-floorplan-card";
const WEEK = 7 * 24 * 60 * 60 * 1000;
const OPTIONAL_FLOOR_ARRAYS = [
  "openings",
  "texts",
  "furniture",
  "trackers",
  "areas",
  "roofs",
  "panels",
  "screens",
  "lightLayers",
  "overlays",
] as const;

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function isValidWall(wall: unknown): boolean {
  return (
    isRecord(wall) &&
    Number.isFinite(wall.x1) &&
    Number.isFinite(wall.y1) &&
    Number.isFinite(wall.x2) &&
    Number.isFinite(wall.y2)
  );
}

function isValidFloor(floor: unknown): boolean {
  if (!isRecord(floor) || typeof floor.id !== "string" || !floor.id) return false;
  if (!Array.isArray(floor.walls) || !floor.walls.every(isValidWall)) return false;
  if (!Array.isArray(floor.items) || !floor.items.every(isRecord)) return false;
  for (const key of OPTIONAL_FLOOR_ARRAYS) {
    const value = floor[key];
    if (value !== undefined && (!Array.isArray(value) || !value.every(isRecord))) return false;
  }
  return true;
}
type Params = NonNullable<CardEditDialog["_params"]>;
// HA can remount the visual editor while the same Add card dialog is open.
const sessions = new WeakMap<Params, NewPlanDraft>();

export class NewPlanDraft {
  pending?: FloorplanCardConfig;
  savedAt?: number;
  warning = "";
  private raw: string | null = null;

  static open(editor: HTMLElement, user: string): NewPlanDraft | undefined {
    const dialog = findCardEditDialog(editor);
    const params = dialog?._params;
    const card = dialog?._cardConfig as FloorplanCardConfig | undefined;
    if (!params?.isNew || card?.type !== TYPE) return;
    const view = location.hash.startsWith("#/") ? location.hash.slice(1) : location.pathname;
    const key = `easy-floorplan:draft:v1:${user}:${view}`;
    const current = sessions.get(params);
    // YAML can replace the stub while recovery is pending in the same dialog.
    if ((!current || current.pending) &&
        (card.floors || card.walls || card.items || card.furniture || card.texts || card.areas)) return;
    if (current) return current.key === key ? current : undefined;
    const draft = new NewPlanDraft(key);
    sessions.set(params, draft);
    // HA has no saved event. Observe only this dialog's successful write,
    // not a click or a disconnect (both can happen without a save).
    const save = params.saveCardConfig!;
    try {
      params.saveCardConfig = async function (config) {
        const result = await save.call(this, config);
        // Undo during Save can restore the saved plan with a newer timestamp.
        try {
          if (!draft.pending && draft.raw !== null && configsEqual(config, JSON.parse(draft.raw).config)) {
            draft.discard();
          }
        } catch { /* An unreadable draft must not turn a successful Save into an error. */ }
        return result;
      };
    } catch { /* Read-only dialog: leave recovery available until discarded. */ }
    return draft;
  }

  private constructor(private key: string) {
    try {
      this.raw = localStorage.getItem(key);
      if (this.raw === null) return;
      const { savedAt, config }: { savedAt: number; config: FloorplanCardConfig } = JSON.parse(this.raw);
      if (!Number.isFinite(savedAt) || Date.now() - savedAt > WEEK || config?.type !== TYPE ||
          !Array.isArray(config.floors) || !config.floors.length ||
          !config.floors.every(isValidFloor)) {
        this.discard();
        return;
      }
      validateYCoordinates(config);
      this.pending = config;
      this.savedAt = savedAt;
    } catch {
      this.discard();
    }
  }

  write(config: FloorplanCardConfig): void {
    if (this.pending) return;
    try {
      if (localStorage.getItem(this.key) !== this.raw) {
        this.warning = "Draft not saved: another editor changed it. Use Save to keep this plan.";
        return;
      }
      const raw = JSON.stringify({ savedAt: Date.now(), config });
      localStorage.setItem(this.key, raw);
      this.raw = raw;
      this.warning = "";
    } catch {
      this.warning = "Draft not saved on this device. Use Save to keep this plan.";
    }
  }

  discard(): void {
    this.pending = undefined;
    try {
      if (this.raw !== null && localStorage.getItem(this.key) === this.raw) {
        localStorage.removeItem(this.key);
        this.raw = null;
      }
    } catch { /* A storage failure must not turn a successful Save into an error. */ }
  }
}
