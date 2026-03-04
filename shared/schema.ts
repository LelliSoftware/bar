import { pgTable, text, serial, integer, timestamp } from "drizzle-orm/pg-core";
import { createInsertSchema } from "drizzle-zod";
import { z } from "zod";

export const users = pgTable("users", {
  id: serial("id").primaryKey(),
  username: text("username").notNull().unique(),
  pin: text("pin").notNull().unique(), // 4-digit PIN must be unique for clients
  balance: integer("balance").notNull().default(0), // stored in cents
  role: text("role").notNull().default("client"), // 'admin' | 'client'
});

export const products = pgTable("products", {
  id: serial("id").primaryKey(),
  name: text("name").notNull(),
  price: integer("price").notNull(), // stored in cents
  imageUrl: text("image_url"),
});

export const transactions = pgTable("transactions", {
  id: serial("id").primaryKey(),
  userId: integer("user_id").notNull(),
  productId: integer("product_id"), // Can be null if it's a manual recharge or other transaction, but here we assume all purchases have a product. For recharge, we could use a dummy product or just make it nullable.
  amount: integer("amount").notNull(), // negative for purchases, positive for recharges (or just price of product)
  createdAt: timestamp("created_at").defaultNow(),
});

// Schema for insertion
export const insertUserSchema = createInsertSchema(users).omit({ id: true, balance: true });
export const insertProductSchema = createInsertSchema(products).omit({ id: true });
export const insertTransactionSchema = createInsertSchema(transactions).omit({ id: true, createdAt: true });

// Basic types
export type User = typeof users.$inferSelect;
export type InsertUser = z.infer<typeof insertUserSchema>;
export type Product = typeof products.$inferSelect;
export type InsertProduct = z.infer<typeof insertProductSchema>;
export type Transaction = typeof transactions.$inferSelect;
export type InsertTransaction = z.infer<typeof insertTransactionSchema>;

// API request types
export type LoginRequest = { username?: string; pin?: string }; 
// Admin logs in with username="admin" (password handled via pin field or special auth, but let's just use pin as password for admin to keep it simple, or admin has username/password and pin is just client's pin)
// Wait, user asked: "Admin: Login con username/password fissa (admin/admin per start)."
export type AdminLoginRequest = { username: string; password: string };
export type ClientLoginRequest = { pin: string };

export type RechargeRequest = { amount: number }; // amount in cents
export type PurchaseRequest = { productIds: number[], clientId: number }; // POS sends list of product ids and client ID

export type TransactionResponse = Transaction & { product?: Product, user?: User };
