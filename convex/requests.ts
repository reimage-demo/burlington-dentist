import { getAuthUserId } from "@convex-dev/auth/server";
import { paginationOptsValidator } from "convex/server";
import { ConvexError, v } from "convex/values";
import { mutation, query, type QueryCtx } from "./_generated/server";
import { answers, status } from "./schema";
import { concerns, frequencies, locations, timings, breathing, windows, hasSleep, historyQuestions, relevantHistory } from "../shared/brief";

async function requireStaff(ctx: QueryCtx) {
  const id = await getAuthUserId(ctx);
  const user = id && await ctx.db.get(id);
  if (!user || !user.email || user.email !== process.env.STAFF_EMAIL) throw new ConvexError("Staff login required.");
}

export const available = query({ args: {}, handler: () => process.env.INTAKE_ENABLED === "true" });

export const submit = mutation({
  args: { token: v.string(), answers, name: v.string(), phone: v.string(), callback: v.string(), consent: v.literal(true) },
  handler: async (ctx, input) => {
    if (process.env.INTAKE_ENABLED !== "true") throw new ConvexError("Online callback requests are currently unavailable.");
    const a = input.answers;
    const jaw = a.concerns.includes(concerns[2]);
    const sleep = hasSleep(a.concerns);
    const eligible = relevantHistory(a.concerns);
    for (const question of historyQuestions) {
      const value = a[question.key as "duration" | "daytime" | "study" | "jawImpact"];
      if (value !== undefined && (!eligible.includes(question) || !question.options.includes(value)))
        throw new ConvexError("Please check the additional visit details.");
    }
    if ((a.priorCare?.length ?? 0) > 240) throw new ConvexError("Please shorten the prior care note.");
    if (!/^[a-f0-9-]{36}$/i.test(input.token) || !input.name.trim() || input.name.length > 100 ||
        !/^[+() .0-9-]{7,30}$/.test(input.phone) || !/^\d{7,15}$/.test(input.phone.replace(/\D/g, "")) ||
        !windows.includes(input.callback) || !a.goal.trim() || a.goal.length > 400 || !frequencies.includes(a.frequency) ||
        !a.concerns.length || a.concerns.length > concerns.length || new Set(a.concerns).size !== a.concerns.length ||
        a.concerns.some(c => !concerns.includes(c)) ||
        (jaw ? !locations.includes(a.location ?? "") || !timings.includes(a.timing ?? "") : a.location !== undefined || a.timing !== undefined) ||
        (sleep ? !breathing.includes(a.breathing ?? "") : a.breathing !== undefined)) throw new ConvexError("Please check your answers and contact information.");
    const prior = await ctx.db.query("requests").withIndex("by_token", q => q.eq("token", input.token)).unique();
    if (!prior) await ctx.db.insert("requests", { ...input, name: input.name.trim(), status: "New" });
  },
});

export const inbox = query({
  args: { paginationOpts: paginationOptsValidator },
  handler: async (ctx, { paginationOpts }) => {
    await requireStaff(ctx);
    const result = await ctx.db.query("requests").order("desc").paginate(paginationOpts);
    return { ...result, page: result.page.map(({token, ...row}) => row) };
  },
});
export const updateStatus = mutation({
  args: { id: v.id("requests"), status },
  handler: async (ctx, args) => {
    await requireStaff(ctx);
    await ctx.db.patch(args.id, {status: args.status});
  },
});
