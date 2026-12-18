import { desc, eq, or } from "drizzle-orm";
import { alias } from "drizzle-orm/pg-core";
import { Hono } from "hono";

import { payments, trades, transfers, users } from "../db/schema.js";
import { toPayment, toTrade, toTransfer, toUserSummary } from "../lib/serializers.js";
import { requireAuth, type AppEnv } from "./shared.js";

const MAX_ROWS = 200;

export const historyRoutes = new Hono<AppEnv>();

historyRoutes.use("*", requireAuth);

historyRoutes.get("/trades", async (c) => {
  const rows = await c
    .get("db")
    .select()
    .from(trades)
    .where(eq(trades.userId, c.get("user").id))
    .orderBy(desc(trades.executedAt))
    .limit(MAX_ROWS);

  return c.json({ trades: rows.map(toTrade) });
});

historyRoutes.get("/payments", async (c) => {
  const rows = await c
    .get("db")
    .select()
    .from(payments)
    .where(eq(payments.userId, c.get("user").id))
    .orderBy(desc(payments.createdAt))
    .limit(MAX_ROWS);

  return c.json({ payments: rows.map(toPayment) });
});

const sender = alias(users, "sender");
const recipient = alias(users, "recipient");

/**
 * Cada transferencia viaja con el resumen publico (usuario y nombre) de las dos
 * partes. Antes solo llevaba identificadores y el cliente los traducia con el
 * listado de destinatarios, que devolvia los 20 primeros usuarios del sistema:
 * ademas de exponer el directorio, cualquier contraparte fuera de esos 20
 * aparecia como "#id".
 */
historyRoutes.get("/transfers", async (c) => {
  const userId = c.get("user").id;
  const summary = (table: typeof sender | typeof recipient) => ({
    id: table.id,
    username: table.username,
    firstName: table.firstName,
    lastName: table.lastName,
  });

  const rows = await c
    .get("db")
    .select({ transfer: transfers, sender: summary(sender), recipient: summary(recipient) })
    .from(transfers)
    .innerJoin(sender, eq(sender.id, transfers.senderId))
    .innerJoin(recipient, eq(recipient.id, transfers.recipientId))
    .where(or(eq(transfers.senderId, userId), eq(transfers.recipientId, userId)))
    .orderBy(desc(transfers.createdAt))
    .limit(MAX_ROWS);

  return c.json({
    transfers: rows.map((row) => ({
      ...toTransfer(row.transfer),
      sender: toUserSummary(row.sender),
      recipient: toUserSummary(row.recipient),
    })),
  });
});
