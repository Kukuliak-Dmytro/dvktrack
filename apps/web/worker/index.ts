import handler from "vinext/server/app-router-entry";

export default {
  async fetch(request: Request, env: Env): Promise<Response> {
    const url = new URL(request.url);

    // Zero-latency Edge Gateway: forward all /api/* traffic to the Hono API Worker via Service Binding
    if (url.pathname.startsWith("/api/")) {
      return env.API.fetch(request);
    }

    // All UI routes, i18n middleware, RSC and SSR are handled by vinext
    return handler.fetch(request);
  },
};
