import { z } from "zod";
import * as db from "../db";
import { protectedProcedure, router } from "../_core/trpc";

const productInput = z.object({ name: z.string().min(2).max(160), sku: z.string().max(80).optional(), unit: z.string().min(1).max(24) });
const entryInput = z.object({ productId: z.number().int().positive(), quantity: z.number().positive(), occurredAt: z.number().int().positive(), notes: z.string().max(500).optional() });
const saleInput = entryInput.extend({ totalValue: z.number().nonnegative() });

export const catalogRouter = router({
  list: protectedProcedure.query(({ ctx }) => db.listProducts(ctx.user.id)),
  create: protectedProcedure.input(productInput).mutation(({ ctx, input }) => db.createProduct(ctx.user.id, input)),
  update: protectedProcedure.input(productInput.extend({ id: z.number().int().positive(), active: z.boolean() })).mutation(({ ctx, input }) => db.updateProduct(ctx.user.id, input.id, input)),
  delete: protectedProcedure.input(z.object({ id: z.number().int().positive() })).mutation(({ ctx, input }) => db.deleteProduct(ctx.user.id, input.id)),
});

export const operationsRouter = router({
  list: protectedProcedure.input(z.object({ startAt: z.number().optional(), endAt: z.number().optional() }).optional()).query(({ ctx, input }) => db.listHistory(ctx.user.id, input)),
  createProduction: protectedProcedure.input(entryInput).mutation(({ ctx, input }) => db.createProductionEntry(ctx.user.id, input)),
  updateProduction: protectedProcedure.input(entryInput.extend({ id: z.number().int().positive() })).mutation(({ ctx, input }) => db.updateProductionEntry(ctx.user.id, input.id, input)),
  deleteProduction: protectedProcedure.input(z.object({ id: z.number().int().positive() })).mutation(({ ctx, input }) => db.deleteProductionEntry(ctx.user.id, input.id)),
  createSale: protectedProcedure.input(saleInput).mutation(({ ctx, input }) => db.createSaleEntry(ctx.user.id, input)),
  updateSale: protectedProcedure.input(saleInput.extend({ id: z.number().int().positive() })).mutation(({ ctx, input }) => db.updateSaleEntry(ctx.user.id, input.id, input)),
  deleteSale: protectedProcedure.input(z.object({ id: z.number().int().positive() })).mutation(({ ctx, input }) => db.deleteSaleEntry(ctx.user.id, input.id)),
});

export const goalsRouter = router({
  get: protectedProcedure.input(z.object({ monthKey: z.string().regex(/^\d{4}-\d{2}$/) })).query(({ ctx, input }) => db.getMonthlyGoal(ctx.user.id, input.monthKey)),
  save: protectedProcedure.input(z.object({ monthKey: z.string().regex(/^\d{4}-\d{2}$/), productionTarget: z.number().nonnegative(), salesTarget: z.number().nonnegative(), revenueTarget: z.number().nonnegative() })).mutation(({ ctx, input }) => db.upsertMonthlyGoal(ctx.user.id, input)),
});
