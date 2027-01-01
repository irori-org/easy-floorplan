export function releaseVersion(tag: string): string {
  if (!/^v(0|[1-9]\d*)\.(0|[1-9]\d*)\.(0|[1-9]\d*)$/.test(tag)) {
    throw new Error("Expected a stable tag such as v3.6.0");
  }
  return tag.slice(1);
}

export function checkBanner(messages: unknown[], version: string): void {
  const banner = "%c EASY-FLOORPLAN %c " + version + " ";
  if (!messages.includes(banner)) throw new Error("Expected " + banner);
}
