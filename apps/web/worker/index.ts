import handler from "vinext/server/app-router-entry";

export default {
  async fetch(request: Request, env: Env): Promise<Response> {
    const url = new URL(request.url);

    // Zero-latency Edge Gateway: forward all /api/* traffic to the Hono API Worker via Service Binding
    // In local Vite dev, proxy directly to the local Wrangler API server on 127.0.0.1:4000
    if (url.pathname.startsWith("/api/")) {
      if (url.hostname === "localhost" || url.hostname === "127.0.0.1") {
        const target = new URL(url.pathname + url.search, "http://127.0.0.1:4000");
        return fetch(new Request(target, request));
      }
      return env.API.fetch(request);
    }

    // All UI routes, i18n middleware, RSC and SSR are handled by vinext
    return handler.fetch(request);
  },
};
