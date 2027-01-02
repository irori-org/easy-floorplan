import { afterEach, expect, it, vi } from "vitest";
import { retrySourceRead } from "./source-retry";

afterEach(() => { vi.useRealTimers(); });

it("allows a slow source to load without starting over", async () => {
  vi.useFakeTimers();
  const read = vi.fn(() => new Promise(resolve => setTimeout(() => resolve("loaded"), 6000)));
  const result = retrySourceRead(read);
  await vi.advanceTimersByTimeAsync(6000);
  expect(await result).toBe("loaded");
  expect(read).toHaveBeenCalledTimes(1);
  expect(vi.getTimerCount()).toBe(0);
});

it("stops after one silent request times out", async () => {
  vi.useFakeTimers();
  const read = vi.fn(() => new Promise<never>(() => {}));
  const result = expect(retrySourceRead(read)).rejects.toThrow("timed out after 30 seconds");
  await vi.advanceTimersByTimeAsync(30_000);
  await result;
  expect(read).toHaveBeenCalledTimes(1);
  expect(vi.getTimerCount()).toBe(0);
});

it.each([
  3,
  { error: 3 },
  { error: { code: 3 } },
  { error: { code: "connection_lost" } },
])("retries connection loss %j", async error => {
  vi.useFakeTimers();
  const read = vi.fn().mockRejectedValueOnce(error).mockResolvedValue("loaded");
  const result = retrySourceRead(read);
  await vi.advanceTimersByTimeAsync(500);
  expect(await result).toBe("loaded");
  expect(read).toHaveBeenCalledTimes(2);
});

it("does not retry invalid auth", async () => {
  const read = vi.fn().mockRejectedValue(2);
  await expect(retrySourceRead(read)).rejects.toBe(2);
  expect(read).toHaveBeenCalledTimes(1);
});
