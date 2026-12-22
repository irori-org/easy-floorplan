import { expect, it } from "vitest";
import { migratePlanArea, sourcePlanArea } from "./area-types";
import type { AreaFloorplanCardConfig } from "./area-types";
it("migrates only the source room without mutating input", () => {
 const config = {type:"custom:easy-floorplan-area-card",source:{view:"house",area_id:"room"},items:[{tap_action:{target:{area_id:"real-ha-area"}}}]} as unknown as AreaFloorplanCardConfig;
 const result = migratePlanArea(config);
 expect(result.source).toEqual({view:"house",planArea:"room"});
 expect(config.source?.area_id).toBe("room");
 expect(result.items).toEqual(config.items);
 expect(migratePlanArea(result)).toBe(result);
});
it("prefers the new room including explicit all rooms", () => {
 expect(sourcePlanArea({view:"house",area_id:"old"})).toBe("old");
 expect(sourcePlanArea({view:"house",area_id:"old",planArea:"new"})).toBe("new");
 expect(sourcePlanArea({view:"house",area_id:"old",planArea:""})).toBe("");
 expect(migratePlanArea({source:{view:"house",area_id:"old",planArea:""}} as AreaFloorplanCardConfig).source).toEqual({view:"house",planArea:""});
});

it("preserves the legacy selection when YAML leaves the new key null", () => {
  const config = { type: "custom:easy-floorplan-area-card", source: { view: "house", area_id: "room", planArea: null } };
  expect(migratePlanArea(config as unknown as AreaFloorplanCardConfig).source.planArea).toBe("room");
});
