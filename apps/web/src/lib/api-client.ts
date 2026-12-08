import { hc } from "hono/client";
import type { AppType } from "@dvktrack/api/rpc";

// Browser Hono RPC client: calls relative /api/* which web Worker forwards via Service Binding
export const api = hc<AppType>("/");

// Optional SSR / Server Component Hono RPC client calling Service Binding directly (0 network hops)
export function createServerApiClient(apiBinding: Fetcher) {
  return hc<AppType>("http://internal", {
    fetch: (input: RequestInfo | URL, init?: RequestInit) => apiBinding.fetch(input, init),
  });
}

const STATUS_MESSAGES: Record<number, string> = {
  400: "Invalid request. Please check your input and try again.",
  401: "Authentication required. Please sign in.",
  403: "You don't have permission to perform this action.",
  404: "Resource not found.",
  409: "This resource already exists.",
  422: "Validation failed. Please check your input.",
  500: "Server error. Please try again later.",
};

export async function unwrapJson<T>(res: {
  ok: boolean;
  status: number;
  json(): Promise<unknown>;
}): Promise<T> {
  if (!res.ok) {
    const body = (await res.json().catch(() => ({}))) as { error?: string };
    throw new Error(
      body.error || STATUS_MESSAGES[res.status] || `Request failed with status ${res.status}.`
    );
  }
  return res.json() as Promise<T>;
}

export function toQueryRecord(
  params: Record<string, string | number | boolean | undefined | null>
): Record<string, string> {
  const result: Record<string, string> = {};
  for (const [key, value] of Object.entries(params)) {
    if (value !== undefined && value !== null && value !== "") {
      result[key] = String(value);
    }
  }
  return result;
}
