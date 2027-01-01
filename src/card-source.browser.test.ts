import type { AreaFloorplanCardConfig as FloorplanCardConfig } from "./area-types";
import { afterEach, describe, expect, it, vi } from "vitest";
import "./index";

import type { AreaFloorplanCard } from "./area-card";
import { getFloors, type HomeAssistant } from "./types";

const source = (): import("./types").FloorplanCardConfig => ({ type: "custom:easy-floorplan-card", width: 400, height: 200,
  areas: [{ id: "room", points: [{ x: 0, y: 0 }, { x: 180, y: 0 }, { x: 180, y: 180 }, { x: 0, y: 180 }] }],
  walls: [{ id: "wall", x1: 0, y1: 0, x2: 400, y2: 0 }],
  items: [{ id: "inside", kind: "light", entity: "light.inside", x: 50, y: 50 },
    { id: "outside", kind: "light", entity: "light.outside", x: 300, y: 50 }],
});
const local = (view: "2d" | "3d" = "2d"): FloorplanCardConfig => ({ type: "custom:easy-floorplan-area-card", view,
  source: { dashboard: "lovelace-home", view: "house" },
} as FloorplanCardConfig);
const configOf = (card: AreaFloorplanCard) => (card as unknown as { _config?: FloorplanCardConfig })._config;
function host(callWS = vi.fn().mockResolvedValue({ views: [{ path: "house", cards: [source()] }] })) {
  const card = document.createElement("easy-floorplan-area-card") as AreaFloorplanCard;
  const hass = { callWS, states: {}, entities: {}, formatEntityState: (s: { state: string }) => s.state } as unknown as HomeAssistant;
  card.hass = hass;
  return { card, hass, callWS };
}
afterEach(() => { document.body.innerHTML = ""; });

describe("source card", () => {
  it.each(["2d", "3d"] as const)("renders the shared whole plan in %s", async (view) => {
    const { card, callWS } = host();
    card.setConfig(local(view)); document.body.append(card);
    await vi.waitFor(() => expect(configOf(card)).toBeDefined());
    await card.updateComplete;
    await (card as any)._card.updateComplete;
    expect(configOf(card)!.floors![0].items.map((i) => i.id)).toEqual(["inside", "outside"]);
    expect((card as any)._card.shadowRoot!.querySelectorAll(".fp-item")).toHaveLength(2);
    expect(!!(card as any)._card.shadowRoot!.querySelector(".fp-iso")).toBe(view === "3d");
    card.hass = { ...card.hass!, states: {} };
    await card.updateComplete;
    await (card as any)._card.updateComplete;
    expect(callWS).toHaveBeenCalledTimes(1);
  });
  it("does not install an obsolete response after a configuration change", async () => {
    let resolve!: (v: unknown) => void;
    const callWS = vi.fn().mockImplementationOnce(() => new Promise((r) => { resolve = r; }))
      .mockResolvedValue({ views: [{ path: "house", cards: [source()] }] });
    const { card } = host(callWS);
    card.setConfig(local()); document.body.append(card);
    card.setConfig(local("3d"));
    resolve({ views: [{ path: "house", cards: [source()] }] });
    await new Promise((r) => setTimeout(r, 20));
    expect(configOf(card)?.view).toBe("3d");
    expect(configOf(card)?.floors?.[0].items).toHaveLength(2);
  });
  it.each([new Error("Not authorized to read dashboard"), { code: "unauthorized", message: "Not authorized to read dashboard" }])("shows source failures and can retry: %s", async (error) => {
    const callWS = vi.fn().mockRejectedValue(error);
    const { card } = host(callWS);
    card.setConfig(local()); document.body.append(card);
    await vi.waitFor(() => expect(card.shadowRoot?.querySelector('[role="alert"]')?.textContent).toContain("Not authorized"));
    callWS.mockResolvedValue({ views: [{ path: "house", cards: [source()] }] });
    (card.shadowRoot!.querySelector("ha-button") as HTMLButtonElement).click();
    await vi.waitFor(() => expect(configOf(card)).toBeDefined());
  });
  it("refreshes saved sources and unsubscribes when disconnected", async () => {
    const { card, hass, callWS } = host();
    let saved!: (event: { data?: { url_path?: string | null } }) => void;
    const unsubscribe = vi.fn();
    hass.connection = { subscribeEvents: vi.fn((cb) => { saved = cb; return Promise.resolve(unsubscribe); }) } as unknown as HomeAssistant["connection"];
    card.setConfig(local()); document.body.append(card);
    await vi.waitFor(() => expect(configOf(card)).toBeDefined());
    const changed = source(); changed.items![0].x = 60;
    callWS.mockResolvedValue({ views: [{ path: "house", cards: [changed] }] });
    saved({ data: { url_path: "unrelated" } });
    await card.updateComplete;
    expect(callWS).toHaveBeenCalledTimes(1);
    saved({ data: { url_path: "lovelace-home" } });
    await vi.waitFor(() => expect(configOf(card)?.floors?.[0].items?.[0].x).toBe(60));
    card.remove(); expect(unsubscribe).toHaveBeenCalled();
  });
});

it('registers a second card while leaving the original editor available', async () => {
 const registrations=(window as any).customCards;
 expect(registrations.find((c:any)=>c.type==='easy-floorplan-area-card').preview).toBe(false);
 expect(registrations.some((c:any)=>c.type==='easy-floorplan-card')).toBe(true);
 const original=customElements.get('easy-floorplan-card') as any;
 expect((await original.getConfigElement()).tagName).toBe('EASY-FLOORPLAN-CARD-EDITOR');
 const area=customElements.get('easy-floorplan-area-card') as any;
 expect((await area.getConfigElement()).tagName).toBe("EASY-FLOORPLAN-AREA-CARD-EDITOR");
});

it('cleans up a pending subscription on detach and reloads when reconnected', async () => {
 const {card,hass,callWS}=host();
 let resolve!: (fn:()=>void)=>void;
 const unsubscribe=vi.fn();
 hass.connection={subscribeEvents:vi.fn().mockImplementationOnce(()=>new Promise(r=>{resolve=r;})).mockResolvedValue(vi.fn())} as any;
 card.setConfig(local()); document.body.append(card);
 await vi.waitFor(()=>expect(configOf(card)).toBeDefined());
 card.remove(); resolve(unsubscribe);
 await vi.waitFor(()=>expect(unsubscribe).toHaveBeenCalledOnce());
 const changed=source(); changed.items![0].x=77;
 callWS.mockResolvedValue({views:[{path:'house',cards:[changed]}]});
 document.body.append(card);
 await vi.waitFor(()=>expect(configOf(card)?.floors?.[0].items?.[0].x).toBe(77));
});

it.each(["", "   "])("keeps the setup prompt for a blank source view: %s", async view => {
 const {card,callWS}=host();
 card.setConfig({...local(),source:{view}}); document.body.append(card);
 await card.updateComplete;
 expect(callWS).not.toHaveBeenCalled();
 expect(card.shadowRoot!.querySelector('[role="status"]')).not.toBeNull();
 expect(card.shadowRoot!.querySelector('[role="status"]')?.textContent).toContain("Source view");
 expect(card.shadowRoot!.querySelector('[role="alert"]')).toBeNull();
 card.setConfig(local());
 await vi.waitFor(()=>expect(configOf(card)).toBeDefined());
});
it.each([0, 1, null, false, {}])("shows a validation error for a non-string source view: %j", async view => {
 const {card,callWS}=host();
 card.setConfig({...local(),source:{view:view as unknown as string}}); document.body.append(card);
 await vi.waitFor(()=>expect(card.shadowRoot?.querySelector('[role="alert"]')?.textContent).toContain("source.view must name a dashboard view path"));
 expect(callWS).not.toHaveBeenCalled();
 card.setConfig(local());
 await vi.waitFor(()=>expect(configOf(card)).toBeDefined());
});
it("reloads the default dashboard only for default-dashboard saves", async () => {
 const {card,hass,callWS}=host();
 let saved!: (event: any)=>void;
 hass.connection={subscribeEvents:vi.fn(cb=>{saved=cb;return Promise.resolve(vi.fn());})} as any;
 card.setConfig({...local(),source:{view:"house"}}); document.body.append(card);
 await vi.waitFor(()=>expect(configOf(card)).toBeDefined());
 saved({data:{url_path:"other"}});
 expect(callWS).toHaveBeenCalledTimes(1);
 saved({data:{url_path:null}});
 await vi.waitFor(()=>expect(callWS).toHaveBeenCalledTimes(2));
});

function mountAreaEditor(views: import("./floorplan-source").SourceView[], view: string) {
  const { hass } = host(vi.fn(async ({ type }) => type === "lovelace/dashboards/list" ? [] : { views }));
  const editor = document.createElement("easy-floorplan-area-card-editor") as import("./area-editor").AreaFloorplanCardEditor;
  editor.hass = hass;
  editor.setConfig({ ...local(), source: { view } });
  document.body.append(editor);
  return editor;
}

it("explains why there are no source views on a dashboard without floorplans", async () => {
  const editor = mountAreaEditor([{ path: "other", cards: [local()] }], "");
  await vi.waitFor(() => expect(editor.shadowRoot?.textContent).toContain("No Easy Floorplan cards found"));
});

it("guides setup through the source dropdowns until the canvas is ready", async () => {
  const editor = mountAreaEditor([{ path: "house", cards: [source(), source()] }], "");
  await vi.waitFor(() => expect(editor.shadowRoot?.textContent).toContain("house"));
  expect.soft(editor.shadowRoot!.querySelector("p")?.textContent).toContain("Source view");
  expect.soft(editor.shadowRoot!.textContent).not.toContain("canvas below");
  editor.setConfig(local());
  await vi.waitFor(() => expect(editor.shadowRoot?.querySelector('[role="alert"]')?.textContent).toContain("several"));
  expect.soft(editor.shadowRoot!.querySelector('[role="alert"]')?.textContent).toContain("Source card");
  editor.setConfig({ ...local(), source: { view: "house", card_index: 1 } });
  await vi.waitFor(() => expect(editor.shadowRoot?.textContent).toContain("canvas below"));
});

it("lists views with nested floorplans by their original index and retains an empty saved view", async () => {
  const views = [
    { path: "other", cards: [local()] },
    { title: "Drawing", sections: [{ cards: [{ type: "vertical-stack", cards: [source()] }] }] },
    { path: "empty", cards: [] },
  ];
  const editor = mountAreaEditor(views, "empty");
  await vi.waitFor(() => expect(editor.shadowRoot?.textContent).toContain("Drawing"));
  const view = editor.shadowRoot!.querySelectorAll("select")[1];
  expect([...view.options].map(o => o.value)).toEqual(["", "1", "empty"]);
  expect(view.value).toBe("empty");
  view.value = "1";
  view.dispatchEvent(new Event("change"));
  await vi.waitFor(() => expect(editor.shadowRoot?.querySelector("easy-floorplan-card-editor")).toBeTruthy());
  expect([...view.options].map(o => o.value)).toEqual(["", "1"]);
});

it("only offers Project settings the Area card can save and skips inherited wall repairs", async () => {
  const drawing = source();
  drawing.walls!.push({ id: "short", x1: 200, y1: 150, x2: 200, y2: 4 });
  const editor = mountAreaEditor([{ path: "house", cards: [drawing] }], "house");
  const child = await vi.waitFor(() => {
    const canvas = editor.shadowRoot?.querySelector<import("./editor").FloorplanCardEditor>("easy-floorplan-card-editor");
    expect(canvas).toBeTruthy();
    return canvas!;
  });
  await child.updateComplete;
  const root = child.shadowRoot!;
  root.querySelector<HTMLButtonElement>("#project-tab")!.click();
  await child.updateComplete;
  expect.soft([...root.querySelectorAll("#project-settings-page [data-group]")].map(g => g.getAttribute("data-group")))
    .toEqual(["Project", "Floor switcher"]);
  expect.soft(root.querySelector("#project-category-symbols")).toBeNull();
  expect.soft(root.querySelector(".wall-check-bar")).toBeNull();
  expect(root.querySelector(".wall-check-mark")).toBeNull();
});


it("offers dashboard, view, card, floor and room dropdowns and saves local devices", async () => {
 const area=customElements.get("easy-floorplan-area-card") as typeof import("./area-card").AreaFloorplanCard;
 const editor=await area.getConfigElement() as import("./area-editor").AreaFloorplanCardEditor;
 const callWS=vi.fn(async (request: {type:string;url_path?:string}) => request.type === "lovelace/dashboards/list"
   ? [{url_path:"home",title:"Home"},{url_path:"other",title:"Other"}]
   : {views:[{path:"",title:"Drawing",cards:[{...source(),title:"House"}, {...source(),title:"Annex"}]}]});
 editor.hass={callWS,states:{},entities:{}} as unknown as HomeAssistant;
 editor.setConfig({type:"custom:easy-floorplan-area-card",source:{dashboard:"home",view:"0",card_index:1}});
 document.body.append(editor);
 await vi.waitFor(()=>expect(editor.shadowRoot?.querySelectorAll("select")).toHaveLength(5));
 await vi.waitFor(()=>expect(editor.shadowRoot?.textContent).toContain("Annex"));
 await vi.waitFor(()=>expect((editor as any)._view).toBeDefined());
 const selects=editor.shadowRoot!.querySelectorAll("select");
 expect([...selects].map(s=>s.value)).toEqual(["home","0","1","",""]);
 const child=(editor as any)._editor;
 await child.updateComplete;
 expect(child.shadowRoot.querySelectorAll(".tool-rail button")).toHaveLength(1);
 expect(child.shadowRoot.querySelector('[aria-label="Add floor"]').hidden).toBe(true);
 child._addMenuOpen=true; await child.updateComplete;
 expect(child.shadowRoot.querySelector(".add-pop").textContent.trim()).toBe("Device");
 expect(selects[1].querySelector('option[value="0"]')?.textContent).toBe("Drawing");
 expect(selects[2].querySelector('option[value="1"]')?.textContent).toBe("Annex");
 const edited=structuredClone((editor as any)._view);
 edited.floors[0].items.push({id:"local",entity:"sensor.extra",kind:"sensor",x:40,y:40});
 let saved:any;
 editor.addEventListener("config-changed",e=>saved=(e as CustomEvent).detail.config);
 (editor as any)._editor.dispatchEvent(new CustomEvent("config-changed",{detail:{config:edited},bubbles:true,composed:true}));
 expect(saved.items.map((i:any)=>i.id)).toEqual(["local"]);
 expect(saved.walls).toBeUndefined();
 selects[0].value="other"; selects[0].dispatchEvent(new Event("change"));
 expect(saved.source).toEqual({dashboard:"other",view:""});
});

it("reopens saved source selections and keeps devices on Upper when filtering floors", async () => {
 const {hass}=host();
 const floor=(id:string)=>({id,name:id,walls:[],openings:[],items:[],furniture:[],texts:[],trackers:[],areas:[]});
 const drawing={...source(),floors:[floor("ground"),floor("upper")]};
 hass.callWS=vi.fn(async (m:any)=>m.type==="lovelace/dashboards/list" ? [{url_path:"review-src",title:"Review"}] : {views:[{path:"two",cards:[source(),drawing]}]}) as any;
 const editor=document.createElement("easy-floorplan-area-card-editor") as any;
 editor.hass=hass;
 editor.setConfig({type:"custom:easy-floorplan-area-card",source:{dashboard:"review-src",view:"two",card_index:1,floor_id:"upper"},items:[{id:"upper-local",kind:"sensor",entity:"sensor.test",x:40,y:40}]});
 document.body.append(editor);
 await vi.waitFor(()=>expect(editor._view).toBeDefined());
 const select=(name:string)=>[...editor.shadowRoot.querySelectorAll("label")].find((l:any)=>l.textContent.startsWith(name)).querySelector("select") as HTMLSelectElement;
 for(const [name,value] of [["Source dashboard","review-src"],["Source view","two"],["Source card","1"],["Source floor","upper"]]) expect(select(name).value).toBe(value);
 let saved:any; editor.addEventListener("config-changed",(e:CustomEvent)=>saved=e.detail.config);
 for(const value of ["","ground","upper"]) {
  select("Source floor").value=value;select("Source floor").dispatchEvent(new Event("change"));
  await vi.waitFor(()=>expect(editor._view).toBeDefined());
  expect(saved.items).toBeUndefined();
  expect(saved.floors.find((f:any)=>f.id==="upper").items[0].id).toBe("upper-local");
  expect(editor._view.floors.find((f:any)=>f.id==="ground")?.items.some((i:any)=>i.id==="upper-local")??false).toBe(false);
 }
 const child=editor._editor;await child.updateComplete;
 expect(child.shadowRoot.querySelectorAll(".tool-rail button")).toHaveLength(1);
 expect(child.shadowRoot.querySelector('[aria-label="Add floor"]').hidden).toBe(true);
});

it("lets a local device reuse an inherited ID on another floor", async () => {
  const ground = { ...getFloors(source())[0], id: "ground" };
  const upper = { ...ground, id: "upper", items: [] };
  const drawing = { ...source(), floors: [ground, upper] };
  const editor = mountAreaEditor([{ path: "house", cards: [drawing] }], "house");
  const device = { ...ground.items[0], entity: "light.upper" };
  editor.setConfig({ ...local(), floors: [{ id: "upper", items: [device] } as typeof ground] });
  const child = (editor as any)._editor;
  await vi.waitFor(() => expect(child.shadowRoot?.querySelector("#editing-floor")).toBeTruthy());
  const root = child.shadowRoot as ShadowRoot;
  const select = root.querySelector<HTMLSelectElement>("#editing-floor")!;
  for (const id of ["ground", "upper"]) {
    select.value = id;
    select.dispatchEvent(new Event("change"));
    child._selection = [{ kind: "item", id: device.id }];
    await child.updateComplete;
    expect(!!root.querySelector(".inherited-note")).toBe(id === "ground");
  }
  let saved: FloorplanCardConfig | undefined;
  editor.addEventListener("config-changed", e => { saved = (e as CustomEvent).detail.config; });
  child._updateItem(device.id, { x: 85 });
  expect(saved?.floors).toEqual([{ id: "upper", items: [{ ...device, x: 85 }] }]);
  editor.remove();
  const reopened = mountAreaEditor([{ path: "house", cards: [drawing] }], "house");
  reopened.setConfig(saved!);
  await vi.waitFor(() => expect((reopened as any)._view?.floors).toMatchObject([
    { id: "ground", items: [{ ...ground.items[0], x: 50, locked: true }, expect.anything()] },
    { id: "upper", items: [{ ...device, x: 85 }] },
  ]));
});

it("keeps inherited inspectors read-only without losing local-device undo", async () => {
 const {hass}=host();
 hass.callWS=vi.fn(async (m:any)=>m.type==="lovelace/dashboards/list" ? [] : {views:[{path:"house",cards:[{...source(),furniture:[{id:"sofa",type:"sofa",x:200,y:100,w:100,h:50,angle:0}]}]}]}) as any;
 const editor=document.createElement("easy-floorplan-area-card-editor") as any;
 editor.hass=hass;editor.setConfig(local());document.body.append(editor);
 await vi.waitFor(()=>expect(editor._view).toBeDefined());
 const child=editor._editor;
 const inheritedWalls=structuredClone(child._floor().walls);
 editor.addEventListener("config-changed", (event:CustomEvent) => editor.setConfig(structuredClone(event.detail.config)));
 child._addItem("generic");
 await child.updateComplete;
 const localId=child._selection[0].id;
 const historyLength=child._history.length;
 expect(historyLength).toBeGreaterThan(0);
 for(const selection of [[{kind:"wall",id:"wall"}],[{kind:"furniture",id:"sofa"}],[{kind:"item",id:"inside"}], [{kind:"item",id:localId},{kind:"wall",id:"wall"}]]) {
   child._selection=selection;await child.updateComplete;
   expect(child.shadowRoot.querySelector(".inherited-note")?.textContent).toContain("source card");
   for(const action of ["Unlock","Duplicate","Delete"]) expect(child.shadowRoot.querySelector(`[aria-label="${action}"]`)).toBeNull();
   expect(child.shadowRoot.querySelector("#object-settings-page")).toBeNull();
   child._deleteSelected();child._duplicate();child._setLocked(false);child._copy();child._paste();
   expect(child._history).toHaveLength(historyLength);
 }
 child._selection=[{kind:"item",id:localId}];await child.updateComplete;
 expect(child.shadowRoot.querySelector('[aria-label="Delete"]')).not.toBeNull();
 child._setLocked(true);await child.updateComplete;
 expect(child.shadowRoot.querySelector('[aria-label="Unlock"]')).not.toBeNull();
 child._undo();child._undo();
 expect(child._floor().items.some((i:any)=>i.id===localId)).toBe(false);
 expect(child._floor().walls).toEqual(inheritedWalls);
 expect(child._floor().furniture.some((f:any)=>f.id==="sofa")).toBe(true);
});

it("refreshes a source saved while its first read is pending", async () => {
  const { card, hass, callWS } = host();
  let saved!: (event: { data: { url_path: string } }) => void;
  hass.connection = { subscribeEvents: vi.fn(cb => {
    saved = cb;
    return Promise.resolve(vi.fn());
  }) } as unknown as HomeAssistant["connection"];
  let finish!: (data: unknown) => void;
  const changed = source();
  changed.items![0].x = 60;
  callWS.mockReturnValueOnce(new Promise(resolve => { finish = resolve; }))
    .mockResolvedValue({ views: [{ path: "house", cards: [changed] }] });
  card.setConfig(local());
  document.body.append(card);
  await vi.waitFor(() => expect(callWS).toHaveBeenCalledTimes(1));
  saved({ data: { url_path: "lovelace-home" } });
  finish({ views: [{ path: "house", cards: [source()] }] });
  await vi.waitFor(() => expect(configOf(card)?.floors?.[0].items?.[0].x).toBe(60));
});

it("shares reads across separately parsed copies of a dashboard save", async () => {
  const { card, hass, callWS } = host();
  type Saved = (event: { data: { url_path: string }; context: { id: string } }) => void;
  const listeners: Saved[] = [];
  hass.connection = { subscribeEvents: (cb: Saved) => {
    listeners.push(cb);
    return Promise.resolve(vi.fn());
  } } as unknown as HomeAssistant["connection"];
  const other = host().card;
  for (const c of [card, other]) {
    c.hass = hass;
    c.setConfig(local());
    document.body.append(c);
  }
  await vi.waitFor(() => expect(configOf(other)).toBeDefined());
  expect(listeners).toHaveLength(2);
  const before = callWS.mock.calls.length;
  for (const id of ["first", "second"]) {
    for (const cb of listeners) cb({ data: { url_path: "lovelace-home" }, context: { id } });
  }
  expect(callWS).toHaveBeenCalledTimes(before + 2);
});

it("shows progress while the first source view choices are pending", async () => {
  const editor = document.createElement("easy-floorplan-area-card-editor") as import("./area-editor").AreaFloorplanCardEditor;
  let finish!: (data: unknown) => void;
  const pending = new Promise(resolve => { finish = resolve; });
  editor.hass = host(vi.fn(({ type }) => type === "lovelace/dashboards/list" ? Promise.resolve([]) : pending)).hass;
  editor.setConfig({ ...local(), source: { view: "" } });
  document.body.append(editor);
  await vi.waitFor(() => expect(editor.shadowRoot?.textContent).toContain("Loading dashboards and views"));
  finish({ views: [] });
  await vi.waitFor(() => expect(editor.shadowRoot?.textContent).not.toContain("Loading dashboards and views"));
});

it("shows one message and one retry for a missing source dashboard", async () => {
  const missing = { code: "config_not_found", message: "Unknown config specified: lovelace-home" };
  let config = () => Promise.reject(missing) as Promise<unknown>;
  const editor = document.createElement("easy-floorplan-area-card-editor") as import("./area-editor").AreaFloorplanCardEditor;
  editor.hass = host(vi.fn(({ type }) => type === "lovelace/dashboards/list" ? Promise.resolve([]) : config())).hass;
  editor.setConfig(local());
  document.body.append(editor);
  const root = editor.shadowRoot!;
  await vi.waitFor(() => expect(root.querySelector('[role="alert"]')?.textContent).toBe("Source dashboard not found: lovelace-home"));
  expect(root.querySelectorAll('[role="alert"]')).toHaveLength(1);
  expect(root.querySelectorAll(".source ha-button")).toHaveLength(1);
  config = () => Promise.resolve({ views: [{ path: "house", title: "House", cards: [source()] }] });
  root.querySelector<HTMLElement>(".source ha-button")!.click();
  await vi.waitFor(() => expect(root.querySelector("easy-floorplan-card-editor")).not.toBeNull());
  expect(root.querySelector('[role="alert"]')).toBeNull();
  expect([...root.querySelectorAll("option")].map(o => o.textContent)).toContain("House");
});

it.each([
  { width: 777, missing: false },
  { width: 777, missing: true },
  { width: 400, missing: false },
])("retries cached drawing and choices together (width $width, missing first: $missing)", async ({ width, missing }) => {
  const dashboard = (title: string, width: number) => ({ views: [{ path: "house", title, cards: [{ ...source(), width }] }] });
  const list = vi.fn().mockRejectedValueOnce(new Error("List failed")).mockResolvedValue([]);
  const read = vi.fn().mockResolvedValueOnce(dashboard("Original", 400));
  const editor = document.createElement("easy-floorplan-area-card-editor") as import("./area-editor").AreaFloorplanCardEditor;
  editor.hass = host(vi.fn(({ type }) => type === "lovelace/dashboards/list" ? list() : read())).hass;
  editor.setConfig(local());
  document.body.append(editor);
  const root = editor.shadowRoot!;
  const retry = () => root.querySelector<HTMLElement>(".source ha-button")!.click();
  await vi.waitFor(() => expect(root.querySelector('[role="alert"]')?.textContent).toContain("List failed"));
  const child = (editor as any)._editor;
  expect(child._config.width).toBe(400);
  child._addItem("generic");
  const first = child._selection[0].id;
  if (missing) {
    read.mockRejectedValueOnce({ code: "config_not_found", message: "Unknown config specified: lovelace-home" });
    retry();
    await vi.waitFor(() => expect(root.querySelector('[role="alert"]')?.textContent).toContain("Source dashboard not found"));
  }
  let finish!: (data: unknown) => void;
  read.mockReturnValueOnce(new Promise(resolve => { finish = resolve; }));
  retry();
  child._addItem("generic");
  const second = child._selection[0].id;
  finish(dashboard("Updated", width));
  await vi.waitFor(() => expect(root.querySelector('option[value="house"]')?.textContent).toBe("Updated"));
  expect(root.querySelector('[role="alert"]')).toBeNull();
  expect(read).toHaveBeenCalledTimes(missing ? 3 : 2);
  expect(child._config.width).toBe(width);
  const ids = () => child._floor().items.map((item: { id: string }) => item.id);
  expect(ids()).toEqual(["inside", "outside", first, second]);
  if (width === 400) {
    child._undo();
    expect(ids()).toEqual(["inside", "outside", first]);
    child._undo();
    expect(ids()).toEqual(["inside", "outside"]);
    child._redo();
    child._redo();
    expect(ids()).toEqual(["inside", "outside", first, second]);
  }
});

it("reports a failed dashboard list next to a missing source with one retry", async () => {
  const editor = document.createElement("easy-floorplan-area-card-editor") as import("./area-editor").AreaFloorplanCardEditor;
  editor.hass = host(vi.fn(({ type }) => Promise.reject(type === "lovelace/dashboards/list"
    ? { code: "unknown_error", message: "List failed" }
    : { code: "config_not_found", message: "No config found." }))).hass;
  editor.setConfig(local());
  document.body.append(editor);
  const root = editor.shadowRoot!;
  await vi.waitFor(() => expect([...root.querySelectorAll('[role="alert"] p')].map(p => p.textContent)).toEqual([
    "Could not load the dashboard list: unknown_error: List failed", "Source dashboard has no saved configuration.",
  ]));
  expect(root.querySelectorAll(".source ha-button")).toHaveLength(1);
});
