import { isIP } from "node:net";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";
export const maxDuration = 30;

const MAX_BODY = 512 * 1024;
const requestHeaders = [
  "accept",
  "content-type",
  "cookie",
  "origin",
  "referer",
  "x-csrftoken",
];
const responseHeaders = [
  "content-type",
  "content-disposition",
  "retry-after",
  "link",
];

function failure(detail: string, status: number) {
  return Response.json(
    { detail },
    { status, headers: { "Cache-Control": "private, no-store" } },
  );
}

async function readBody(request: Request) {
  if (Number(request.headers.get("content-length")) > MAX_BODY) return null;
  if (!request.body) return undefined;
  const reader = request.body.getReader();
  const chunks: Uint8Array[] = [];
  let size = 0;
  for (;;) {
    const { value, done } = await reader.read();
    if (done) break;
    size += value.byteLength;
    if (size > MAX_BODY) {
      await reader.cancel();
      return null;
    }
    chunks.push(value);
  }
  const body = new Uint8Array(size);
  let offset = 0;
  for (const chunk of chunks) {
    body.set(chunk, offset);
    offset += chunk.length;
  }
  return body;
}

async function proxy(
  request: Request,
  context: { params: Promise<{ segments: string[] }> },
) {
  const { segments } = await context.params;
  if (!segments.every((segment) => /^[a-zA-Z0-9_-]+$/.test(segment))) {
    return failure("API endpoint not found.", 404);
  }
  const secret = process.env.PRACTICX_PROXY_SECRET;
  let upstream: URL;
  try {
    upstream = new URL(process.env.PRACTICX_API_ORIGIN || "");
    const loopback =
      !process.env.VERCEL &&
      upstream.protocol === "http:" &&
      ["localhost", "127.0.0.1"].includes(upstream.hostname);
    if (
      (!loopback && upstream.protocol !== "https:") ||
      upstream.username ||
      upstream.password ||
      upstream.pathname !== "/" ||
      upstream.search ||
      upstream.hash ||
      !secret ||
      secret.length < 32
    ) {
      return failure("The hosted API is not configured.", 503);
    }
  } catch {
    return failure("The hosted API is not configured.", 503);
  }

  upstream.pathname = "/api/v1/" + segments.join("/") + "/";
  upstream.search = new URL(request.url).search;
  const headers = new Headers();
  for (const name of requestHeaders) {
    const value = request.headers.get(name);
    if (value) headers.set(name, value);
  }
  headers.set("x-practicx-proxy-secret", secret);
  // Vercel supplies this IP. Local tests deliberately use a loopback identity.
  const address = process.env.VERCEL
    ? request.headers.get("x-vercel-forwarded-for")?.split(",")[0].trim()
    : "127.0.0.1";
  if (address && isIP(address)) headers.set("x-practicx-client-ip", address);

  const body = await readBody(request);
  if (body === null)
    return failure("Request exceeds the 512 KiB upload limit.", 413);
  try {
    const response = await fetch(upstream, {
      method: request.method,
      headers,
      body,
      redirect: "manual",
      cache: "no-store",
      signal: AbortSignal.timeout(22000),
    });
    if (response.status >= 300 && response.status < 400) {
      return failure("The hosted API returned an unexpected redirect.", 502);
    }
    const outgoing = new Headers({ "Cache-Control": "private, no-store" });
    for (const name of responseHeaders) {
      const value = response.headers.get(name);
      if (value) outgoing.set(name, value);
    }
    for (const cookie of response.headers.getSetCookie())
      outgoing.append("set-cookie", cookie);
    return new Response(response.body, {
      status: response.status,
      headers: outgoing,
    });
  } catch {
    return failure("The hosted API could not be reached.", 502);
  }
}

export {
  proxy as GET,
  proxy as HEAD,
  proxy as POST,
  proxy as PATCH,
  proxy as PUT,
  proxy as DELETE,
};
