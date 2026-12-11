import { authTables } from "@convex-dev/auth/server";
import { defineSchema, defineTable } from "convex/server";
import { v } from "convex/values";

export const answers = v.object({
  concerns: v.array(v.string()), frequency: v.string(), goal: v.string(),
  duration: v.optional(v.string()), daytime: v.optional(v.string()), study: v.optional(v.string()),
  jawImpact: v.optional(v.string()), priorCare: v.optional(v.string()),
  breathing: v.optional(v.string()), location: v.optional(v.string()), timing: v.optional(v.string()),
});
export const status = v.union(v.literal("New"), v.literal("Contacted"), v.literal("Closed"));
export default defineSchema({
  ...authTables,
  requests: defineTable({
    token: v.string(), answers, name: v.string(), phone: v.string(),
    callback: v.string(), consent: v.literal(true), status,
  }).index("by_token", ["token"])
    .index("by_status", ["status"])
    .searchIndex("find_name", {searchField:"name", filterFields:["status"]}),
});
