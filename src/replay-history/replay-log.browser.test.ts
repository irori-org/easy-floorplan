import { afterEach, describe, expect, it } from "vitest";
import { userEvent } from "@vitest/browser/context";
import "./replay-panel";

async function openLog() {
  const panel = document.createElement("easy-floorplan-replay-panel");
  panel.visible = true;
  panel.logExpanded = true;
  panel.events = [
    { timestamp: 1000.125, entityId: "light.lamp", oldState: "off", newState: "on" },
    { timestamp: 1000.875, entityId: "light.lamp", oldState: "on", newState: "off" },
  ];
  const seeks: number[] = [];
  panel.addEventListener("seek", (ev) => seeks.push((ev as CustomEvent).detail.timestamp));
  document.body.append(panel);
  await panel.updateComplete;
  return { root: panel.shadowRoot!, seeks };
}

afterEach(() => document.body.replaceChildren());

describe("Replay log", () => {
  it("seeks once to the clicked event even when the displayed times match", async () => {
    const { root, seeks } = await openLog();
    await userEvent.click(root.querySelectorAll(".replay-event-change")[1]);
    expect(seeks).toEqual([1000.875]);
  });

  it("lets the keyboard step through the rows and seek with Enter or Space", async () => {
    const { root, seeks } = await openLog();
    root.querySelector<HTMLButtonElement>(".replay-log-toggle")!.focus();
    await userEvent.keyboard("{Tab}{Enter}{Tab} ");
    expect(seeks).toEqual([1000.125, 1000.875]);
  });

  it("lets a drag select text without seeking, then accepts a keyboard seek", async () => {
    const { root, seeks } = await openLog();
    const time = root.querySelector(".replay-event-time")!;
    const change = root.querySelector(".replay-event-change")!;
    await userEvent.dragAndDrop(time, change);
    expect(window.getSelection()?.toString()).toContain("light.lamp");
    expect(seeks).toEqual([]);
    await userEvent.keyboard("{Enter}");
    expect(seeks).toEqual([1000.125]);
  });

  it("seeks on a click that takes focus from another selected row", async () => {
    const { root, seeks } = await openLog();
    const first = root.querySelector(".replay-event-time")!;
    const second = root.querySelectorAll<HTMLButtonElement>(".replay-event-item")[1];
    await userEvent.dragAndDrop(first, root.querySelector(".replay-event-change")!);
    expect(window.getSelection()?.toString()).toContain("light.lamp");
    second.addEventListener("mousedown", (ev) => ev.preventDefault(), { once: true });
    await userEvent.click(second);
    expect(seeks).toEqual([1000.875]);
  });

  it("seeks on a click on a row that already has selected text", async () => {
    const { root, seeks } = await openLog();
    const row = root.querySelector<HTMLButtonElement>(".replay-event-item")!;
    await userEvent.dragAndDrop(
      root.querySelector(".replay-event-time")!,
      root.querySelector(".replay-event-change")!,
    );
    expect(window.getSelection()?.toString()).toContain("light.lamp");
    expect(seeks).toEqual([]);
    await userEvent.click(row);
    expect(seeks).toEqual([1000.125]);
  });
});
