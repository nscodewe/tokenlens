export async function readJson(request: Request, size: number): Promise<unknown> {
  if (!request.body || Number(request.headers.get("content-length")) > size ||
      request.headers.get("content-type")?.split(";")[0].trim().toLowerCase() !== "application/json" ||
      request.headers.get("sec-fetch-site") === "cross-site") return null;
  const reader = request.body.getReader();
  let timedOut = false;
  const timer = setTimeout(() => { timedOut = true; void reader.cancel().catch(() => {}); }, 3000);
  try {
    const bytes = new Uint8Array(size);
    let offset = 0;
    while (true) {
      const chunk = await reader.read();
      if (timedOut) return null;
      if (chunk.done) break;
      if (offset + chunk.value.length > size) return null;
      bytes.set(chunk.value, offset);
      offset += chunk.value.length;
    }
    const body = new TextDecoder("utf-8", { fatal: true }).decode(bytes.subarray(0, offset));
    return JSON.parse(body);
  } catch {
    return null;
  } finally {
    clearTimeout(timer);
    void reader.cancel().catch(() => {});
  }
}
