const apiPath = /^\/(?:v[89]-api\/|journal-api\/)|^\/api\/config$/;
const methods = new Set(["GET", "HEAD", "POST", "DELETE"]);
const message = "暫時無法取得資料，請重新嘗試。";

function security(headers) {
  headers.set("Cache-Control", "private, no-store");
  headers.set("Referrer-Policy", "no-referrer");
  headers.set("X-Frame-Options", "DENY");
  headers.set("X-Content-Type-Options", "nosniff");
}

function problem(status) {
  const headers = new Headers({ "Content-Type": "application/json; charset=utf-8" });
  security(headers);
  return new Response(JSON.stringify({ error: message }), { status, headers });
}

export default {
  async fetch(request, env) {
    const url = new URL(request.url);
    if (!apiPath.test(url.pathname)) return env.ASSETS.fetch(request);
    if (!methods.has(request.method)) return problem(405);
    if (url.origin !== env.PUBLIC_ORIGIN) return problem(403);
    const write = !["GET", "HEAD"].includes(request.method);
    if (write && request.headers.get("Origin") !== env.PUBLIC_ORIGIN) return problem(403);
    if (!env.API_ORIGIN || !env.API_SERVICE_SECRET) return problem(503);

    try {
      const target = new URL(env.API_ORIGIN);
      if (target.protocol !== "https:" || target.origin !== env.API_ORIGIN || target.origin === url.origin) return problem(503);
      target.pathname = url.pathname;
      target.search = url.search;
      const headers = new Headers({ "X-NSYSU-Gateway": env.API_SERVICE_SECRET });
      for (const key of ["Accept", "Content-Type", "Cookie", "Origin"]) {
        if (request.headers.has(key)) headers.set(key, request.headers.get(key));
      }
      const result = await fetch(target, { method: request.method, body: write ? request.body : undefined,
        headers, cache: "no-store", redirect: "manual" });
      if (result.status >= 300 && result.status < 400) return problem(502);
      const responseHeaders = new Headers();
      for (const key of ["Content-Type", "Content-Disposition"]) {
        if (result.headers.has(key)) responseHeaders.set(key, result.headers.get(key));
      }
      for (const cookie of result.headers.getSetCookie()) responseHeaders.append("Set-Cookie", cookie);
      security(responseHeaders);
      return new Response(result.body, { status: result.status, headers: responseHeaders });
    } catch {
      return problem(503);
    }
  },
};
