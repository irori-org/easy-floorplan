import { expect, it } from "vitest";
import { sourceError } from "./source-error";

it("shows HA rejection details without exposing the request payload", () => {
  const error = { code: "not_found", message: "Dashboard missing" };
  expect(sourceError(error)).toBe("not_found: Dashboard missing");
  expect(sourceError({ error, request: "private" })).toBe("not_found: Dashboard missing");
  expect(sourceError({ code: 403 })).toBe("403");
  expect(sourceError(new Error("Missing view"))).toBe("Missing view");
  expect(sourceError("Disconnected")).toBe("Disconnected");
  expect(sourceError({})).toContain("Unknown source error");
});

it("explains connection errors without a redundant prefix", () => {
  expect(sourceError(3)).toBe("Connection lost");
  expect(sourceError({ error: 3, request: "private" })).toBe("Connection lost");
  expect(sourceError({ error: { code: "connection_lost" } })).toBe("Connection lost");
  expect(sourceError({ code: "connection_lost", message: "Server disconnected" })).toBe("Server disconnected");
  expect(sourceError({ error: { code: 3 } })).toBe("Connection lost");
  expect(sourceError({ code: 3, message: "Connection lost" })).toBe("Connection lost");
});

it("explains a missing dashboard without HA's error code", () => {
  const missing = { code: "config_not_found", message: "Unknown config specified: my-dashboard" };
  expect(sourceError(missing)).toBe("Source dashboard not found: my-dashboard");
  expect(sourceError({ error: missing })).toBe("Source dashboard not found: my-dashboard");
  expect(sourceError({ code: "config_not_found", message: "No config found." }))
    .toBe("Source dashboard has no saved configuration.");
});
