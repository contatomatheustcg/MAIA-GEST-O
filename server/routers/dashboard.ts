import { z } from "zod";
import * as db from "../db";
import { protectedProcedure, router } from "../_core/trpc";

const dashboardInput = z.object({
  startAt: z.number().int().positive(),
  endAt: z.number().int().positive(),
  goalMonth: z.string().regex(/^\d{4}-\d{2}$/),
});

export const dashboardRouter = router({
  get: protectedProcedure.input(dashboardInput).query(({ ctx, input }) => db.getDashboard(ctx.user.id, input)),
});
