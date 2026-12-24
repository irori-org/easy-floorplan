function connectionLost(reason: unknown): boolean {
  const outer = reason as { error?: unknown } | null;
  const error = outer?.error ?? reason;
  const detail = error as { message?: unknown; code?: unknown } | null;
  const message = detail?.message ?? error;
  return error === 3 || detail?.code === 3 || detail?.code === "connection_lost" ||
    (typeof message === "string" && /^connection lost\.?$/i.test(message.trim()));
}

async function timedRead<T>(read: () => Promise<T>): Promise<T> {
  let timer: ReturnType<typeof setTimeout> | undefined;
  const timeout = new Promise<never>((_, reject) => {
    timer = setTimeout(() => reject(new Error("Source request timed out after 30 seconds.")), 30_000);
  });
  try {
    return await Promise.race([read(), timeout]);
  } finally {
    clearTimeout(timer);
  }
}

// Only for read-only source lookups. Keep the whole retry chain in the shared promise.
export async function retrySourceRead<T>(read: () => Promise<T>): Promise<T> {
  const delays = [500, 1000];
  for (let attempt = 0; ; attempt++) {
    try {
      return await timedRead(read);
    } catch (error) {
      if (attempt >= delays.length || !connectionLost(error)) throw error;
      await new Promise<void>(resolve => setTimeout(resolve, delays[attempt]));
    }
  }
}
