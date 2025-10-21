import { mutation, query } from "./_generated/server";

export const store = mutation(async (ctx) => {
  const identity = await ctx.auth.getUserIdentity();
  if (!identity) {
    throw new Error("Called storeUser without authentication present");
  }

  // Check if we've already stored this identity before
  const user = await ctx.db
    .query("users")
    .withIndex("by_token", (q) => q.eq("tokenIdentifier", identity.tokenIdentifier))
    .unique();

  if (user !== null) {
    // Update lastActiveAt on login
    await ctx.db.patch(user._id, { lastActiveAt: Date.now() });
    return user._id;
  }

  // Create a new user
  const now = Date.now();
  const email = identity.email ?? (identity.emailAddresses?.[0]?.emailAddress) ?? "";
  const imageUrl = identity.imageUrl ?? identity.profileImageUrl ?? undefined;

  const insertedId = await ctx.db.insert("users", {
    name: identity.name ?? "Anonymous",
    email,
    imageUrl,
    username: identity.username ?? undefined,
    createdAt: now,
    lastActiveAt: now,
    tokenIdentifier: identity.tokenIdentifier,
  });

  return insertedId;
});

export const getCurrentUser = query(async (ctx) => {
  const identity = await ctx.auth.getUserIdentity();
  if (!identity) {
    return null;
  }

  const user = await ctx.db
    .query("users")
    .withIndex("by_token", (q) => q.eq("tokenIdentifier", identity.tokenIdentifier))
    .unique();

  return user;
});