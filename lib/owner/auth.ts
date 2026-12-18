import { ApiError, database, iso, runtimeValue, sha256 } from "./db";

export type OwnerUser = { id: string; email: string; role: "owner" | "staff"; sessionId: string };
export const sessionCookie = "se_owner_session";
export function checkOrigin(request: Request) {
  const origin = request.headers.get("origin");
  const allowed = [runtimeValue("SITE_ORIGIN") || "https://sproutessence.com"];
  if (process.env.NODE_ENV !== "production") allowed.push("http://127.0.0.1:3000", "http://localhost:3000");
  if (!origin || !allowed.includes(origin) || request.headers.get("x-owner-request") !== "1") throw new ApiError(403, "This request could not be verified. Refresh the app and try again.");
}
export async function membership(request: Request): Promise<Omit<OwnerUser, "sessionId">> {
  // Sites strips client identity headers and supplies verified SIWC identity at its dispatcher.
  const id = request.headers.get("oai-authenticated-user-id"), email = request.headers.get("oai-authenticated-user-email")?.toLowerCase().trim();
  if (!id || !email) throw new ApiError(401, "Please sign in to SproutEssence Orders.");
  const db = database();
  const ownerEmails = runtimeValue("OWNER_EMAILS").toLowerCase().split(",").map(s => s.trim()).filter(Boolean);
  if (ownerEmails.includes(email)) await db.prepare("INSERT OR IGNORE INTO owner_members (email,user_id,role,status,created_at,invited_by) VALUES (?,?,'owner','active',?,'site-owner-configuration')").bind(email, id, iso()).run();
  const member = await db.prepare("SELECT * FROM owner_members WHERE email=?").bind(email).first<{ user_id: string | null; role: string; status: string }>();
  if (!member || member.status !== "active" || (member.user_id && member.user_id !== id)) throw new ApiError(403, "This account has not been authorised to view SproutEssence orders. Ask the owner to add your sign-in email.");
  if (!member.user_id) {
    await db.prepare("UPDATE owner_members SET user_id=? WHERE email=? AND user_id IS NULL AND status='active'").bind(id, email).run();
    const bound = await db.prepare("SELECT user_id FROM owner_members WHERE email=?").bind(email).first<{ user_id: string }>();
    if (bound?.user_id !== id) throw new ApiError(403, "Account access could not be verified.");
  }
  return { id, email, role: member.role as OwnerUser["role"] };
}
export function cookieValue(request: Request) { return request.headers.get("cookie")?.split(";").map(s => s.trim()).find(s => s.startsWith(`${sessionCookie}=`))?.slice(sessionCookie.length + 1) ?? ""; }
export async function requireOwner(request: Request): Promise<OwnerUser> {
  const user = await membership(request), token = cookieValue(request);
  const sessionId = await sha256(token);
  const session = token && await database().prepare("SELECT id FROM owner_sessions WHERE id=? AND user_id=? AND revoked_at IS NULL AND expires_at>?").bind(sessionId, user.id, iso()).first();
  if (!session) throw new ApiError(401, "Your device session has ended. Sign in again.");
  return { ...user, sessionId };
}
export function requireAdministrator(user: OwnerUser) { if (user.role !== "owner") throw new ApiError(403, "Only the owner can change business settings or staff access."); }
