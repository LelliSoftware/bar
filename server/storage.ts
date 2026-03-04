import { db } from "./db";
import {
  users, products, transactions,
  type User, type InsertUser,
  type Product, type InsertProduct,
  type Transaction, type InsertTransaction
} from "@shared/schema";
import { eq, desc } from "drizzle-orm";

export interface IStorage {
  getUser(id: number): Promise<User | undefined>;
  getUserByUsername(username: string): Promise<User | undefined>;
  getUserByPin(pin: string): Promise<User | undefined>;
  getUsers(): Promise<User[]>;
  createUser(user: InsertUser): Promise<User>;
  updateUserBalance(id: number, balanceDiff: number): Promise<User>;

  getProducts(): Promise<Product[]>;
  getProduct(id: number): Promise<Product | undefined>;
  createProduct(product: InsertProduct): Promise<Product>;
  updateProduct(id: number, product: Partial<InsertProduct>): Promise<Product | undefined>;
  deleteProduct(id: number): Promise<void>;
  deleteUser(id: number): Promise<void>;
  updateUserPassword(id: number, password: string): Promise<User>;

  getTransactions(): Promise<(Transaction & { product?: Product, user?: User })[]>;
  getClientTransactions(userId: number): Promise<(Transaction & { product?: Product })[]>;
  createTransaction(transaction: InsertTransaction): Promise<Transaction>;
}

export class DatabaseStorage implements IStorage {
  async getUser(id: number) {
    const [user] = await db.select().from(users).where(eq(users.id, id));
    return user;
  }
  async getUserByUsername(username: string) {
    const [user] = await db.select().from(users).where(eq(users.username, username));
    return user;
  }
  async getUserByPin(pin: string) {
    const [user] = await db.select().from(users).where(eq(users.pin, pin));
    return user;
  }
  async getUsers() {
    return await db.select().from(users);
  }
  async createUser(insertUser: InsertUser) {
    const [user] = await db.insert(users).values(insertUser).returning();
    return user;
  }
  async updateUserBalance(id: number, balanceDiff: number) {
    const user = await this.getUser(id);
    if (!user) throw new Error("User not found");
    const [updated] = await db.update(users)
      .set({ balance: user.balance + balanceDiff })
      .where(eq(users.id, id))
      .returning();
    return updated;
  }

  async getProducts() {
    return await db.select().from(products);
  }
  async getProduct(id: number) {
    const [product] = await db.select().from(products).where(eq(products.id, id));
    return product;
  }
  async createProduct(insertProduct: InsertProduct) {
    const [product] = await db.insert(products).values(insertProduct).returning();
    return product;
  }
  async updateProduct(id: number, updateData: Partial<InsertProduct>) {
    const [product] = await db.update(products).set(updateData).where(eq(products.id, id)).returning();
    return product;
  }
  async deleteProduct(id: number) {
    await db.delete(products).where(eq(products.id, id));
  }

  async deleteUser(id: number) {
    // Delete transactions associated with the user first to avoid foreign key constraints if any
    // or just delete the user if no FKs are strictly enforced in this simple setup.
    // In our schema, there's no explicit FK defined in pgTable for transactions.userId, 
    // but it's good practice.
    await db.delete(transactions).where(eq(transactions.userId, id));
    await db.delete(users).where(eq(users.id, id));
  }

  async updateUserPassword(id: number, password: string) {
    const [updated] = await db.update(users)
      .set({ pin: password })
      .where(eq(users.id, id))
      .returning();
    if (!updated) throw new Error("User not found");
    return updated;
  }

  async getTransactions() {
    const txs = await db.select().from(transactions).orderBy(desc(transactions.createdAt));
    const prods = await this.getProducts();
    const usrs = await this.getUsers();
    return txs.map(t => ({
      ...t,
      product: prods.find(p => p.id === t.productId),
      user: usrs.find(u => u.id === t.userId)
    }));
  }
  async getClientTransactions(userId: number) {
    const txs = await db.select().from(transactions).where(eq(transactions.userId, userId)).orderBy(desc(transactions.createdAt)).limit(10);
    const prods = await this.getProducts();
    return txs.map(t => ({
      ...t,
      product: prods.find(p => p.id === t.productId)
    }));
  }
  async createTransaction(transaction: InsertTransaction) {
    const [tx] = await db.insert(transactions).values(transaction).returning();
    return tx;
  }
}

export const storage = new DatabaseStorage();
