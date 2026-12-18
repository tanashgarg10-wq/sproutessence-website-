import { getCloudflareContext } from "@opennextjs/cloudflare";

export type Result<T = Record<string, unknown>> = { results: T[]; success: boolean; meta: { changes: number } };
export type Statement = { bind(...values: unknown[]): Statement; run(): Promise<Result>; first<T = Record<string, unknown>>(): Promise<T | null>; all<T = Record<string, unknown>>(): Promise<Result<T>> };
export type Database = { prepare(sql: string): Statement; batch(statements: Statement[]): Promise<Result[]> };
export function runtimeValue(key: string) {
  try { const env = getCloudflareContext().env as unknown as Record<string, unknown>; if (typeof env[key] === "string") return env[key] as string; } catch { /* The Next build has no Worker bindings. */ }
  return process.env[key] ?? "";
}
export function database(): Database {
  try { const db = (getCloudflareContext().env as unknown as { DB?: Database }).DB; if (db) return db; } catch { /* Report unavailable; never substitute browser or memory storage. */ }
  throw new Error("Order storage is unavailable. Your order has not been confirmed. Please try again.");
}
export function later(work: Promise<unknown>) {
  const safe = work.catch(() => console.error("Background order job needs attention"));
  try { getCloudflareContext().ctx.waitUntil(safe); } catch { void safe; }
}
export function iso() { return new Date().toISOString(); }
export async function sha256(value: string) { return Buffer.from(await crypto.subtle.digest("SHA-256", new TextEncoder().encode(value))).toString("hex"); }
export async function receiptToken(orderNumber: string, requestId: string) {
  const secret = runtimeValue("ORDER_TOKEN_SECRET");
  if (!secret) throw new Error("Secure order receipts are not configured.");
  const key = await crypto.subtle.importKey("raw", new TextEncoder().encode(secret), { name: "HMAC", hash: "SHA-256" }, false, ["sign"]);
  return Buffer.from(await crypto.subtle.sign("HMAC", key, new TextEncoder().encode(`${orderNumber}:${requestId}`))).toString("base64url");
}
export class ApiError extends Error { constructor(public status: number, message: string) { super(message); } }
export function safeText(value: unknown, max = 500) { return typeof value === "string" ? value.trim().slice(0, max) : ""; }
