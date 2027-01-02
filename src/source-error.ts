/** HA WebSocket rejections can be plain objects or wrapped error responses. */
export function sourceError(reason: unknown): string {
  if (reason === 3) return "Connection lost";
  if (typeof reason === "string" && reason.trim()) return reason;
  if (reason && typeof reason === "object") {
    const outer = reason as Record<string, unknown>;
    const inner = outer.error && typeof outer.error === "object"
      ? outer.error as Record<string, unknown> : outer;
    const code = inner.code ?? outer.code;
    const message = inner.message ?? outer.message ?? outer.error;
    if (code === "config_not_found") {
      const path = typeof message === "string" && /^Unknown config specified: (.+)$/.exec(message.trim())?.[1];
      return path ? `Source dashboard not found: ${path}` : "Source dashboard has no saved configuration.";
    }
    const disconnected = outer.error === 3 || code === 3 || code === "connection_lost";
    if (disconnected || typeof code === "number") {
      if (typeof message === "string" && message.trim()) return message;
      if (disconnected) return "Connection lost";
    }
    const details = [code, message].filter(value =>
      typeof value === "number" || (typeof value === "string" && value.trim())
    );
    if (details.length) return details.join(": ");
  }
  return "Unknown source error. Check the Home Assistant connection and retry.";
}
