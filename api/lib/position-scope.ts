import type { SessionUser } from "./auth.js";

export function positionOwnerFilter(user: SessionUser | "legacy") {
  if (user === "legacy") return {};
  return { userId: user.sub };
}

export function withUserId<T extends object>(user: SessionUser | "legacy", doc: T) {
  if (user === "legacy") return doc;
  return { ...doc, userId: user.sub };
}