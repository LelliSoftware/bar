import type { Express } from "express";
import { createServer, type Server } from "http";
import { storage } from "./storage";
import { api } from "@shared/routes";
import { z } from "zod";
import session from "express-session";

declare module "express-session" {
  interface SessionData {
    userId: number;
    role: string;
  }
}

export async function registerRoutes(
  httpServer: Server,
  app: Express
): Promise<Server> {

  const requireAuth = (req: any, res: any, next: any) => {
    if (!req.session.userId) return res.status(401).json({ message: "Unauthorized" });
    next();
  };

  const requireAdmin = (req: any, res: any, next: any) => {
    if (!req.session.userId) {
      console.log("Admin check failed: No userId in session");
      return res.status(401).json({ message: "Unauthorized" });
    }
    
    // Check role from session or database
    if (req.session.role === 'admin') {
      return next();
    }

    storage.getUser(req.session.userId).then(user => {
      if (user && user.role === 'admin') {
        req.session.role = 'admin';
        return next();
      }
      console.log("Admin check failed: User role is not admin", { role: user?.role });
      res.status(401).json({ message: "Unauthorized" });
    }).catch(err => {
      console.error("Admin check error:", err);
      res.status(401).json({ message: "Unauthorized" });
    });
  };

  app.post(api.auth.clientLogin.path, async (req, res) => {
    try {
      const input = api.auth.clientLogin.input.parse(req.body);
      const user = await storage.getUserByPin(input.pin);
      if (!user || user.role !== 'client') return res.status(401).json({ message: "PIN non valido o accesso negato" });
      req.session.userId = user.id;
      req.session.role = user.role;
      req.session.save((err) => {
        if (err) return res.status(500).json({ message: "Session save failed" });
        res.json(user);
      });
    } catch(err) {
      res.status(401).json({ message: "Invalid credentials" });
    }
  });

  app.post(api.auth.adminLogin.path, async (req, res) => {
    try {
      const input = api.auth.adminLogin.input.parse(req.body);
      let admin = await storage.getUserByUsername(input.username);
      if (!admin || admin.pin !== input.password) {
         return res.status(401).json({ message: "Invalid credentials" });
      }
      req.session.userId = admin.id;
      req.session.role = admin.role;
      req.session.save((err) => {
        if (err) {
          console.error("Session save error:", err);
          return res.status(500).json({ message: "Session save failed" });
        }
        res.json(admin);
      });
    } catch(err) {
      res.status(401).json({ message: "Invalid credentials" });
    }
  });

  app.post(api.auth.logout.path, (req, res) => {
    req.session.destroy(() => {
      res.json({ message: "Logged out" });
    });
  });

  app.get(api.auth.me.path, async (req, res) => {
    if (!req.session.userId) return res.status(401).json({ message: "Unauthorized" });
    const user = await storage.getUser(req.session.userId);
    if (!user) return res.status(401).json({ message: "Unauthorized" });
    res.json(user);
  });

  app.post(api.auth.changePassword.path, requireAdmin, async (req, res) => {
    try {
      const input = api.auth.changePassword.input.parse(req.body);
      await storage.updateUserPassword(req.session.userId!, input.password);
      res.json({ message: "Password aggiornata con successo" });
    } catch (err) {
      res.status(400).json({ message: "Errore durante l'aggiornamento della password" });
    }
  });

  app.get(api.clients.list.path, requireAdmin, async (req, res) => {
    try {
      console.log("Fetching clients for admin:", req.session.userId);
      const usersList = await storage.getUsers();
      console.log("Total users in DB:", usersList.length);
      const clients = usersList.filter(u => u.role === 'client');
      console.log("Clients found:", clients.length);
      res.json(clients);
    } catch (err) {
      console.error("Error fetching clients:", err);
      res.status(500).json({ message: "Error fetching clients" });
    }
  });

  app.post(api.clients.create.path, requireAdmin, async (req, res) => {
    try {
      const input = api.clients.create.input.parse(req.body);
      const existingUser = await storage.getUserByUsername(input.username);
      if (existingUser) {
        return res.status(400).json({ message: "Nome utente già esistente" });
      }
      const existingPin = await storage.getUserByPin(input.pin);
      if (existingPin) {
        return res.status(400).json({ message: "PIN già assegnato ad un altro cliente" });
      }
      const user = await storage.createUser({ ...input, role: 'client' });
      res.status(201).json(user);
    } catch (err) {
      if (err instanceof z.ZodError) {
        return res.status(400).json({ message: err.errors[0].message });
      }
      res.status(500).json({ message: "Errore durante la creazione del cliente" });
    }
  });

  app.get(api.clients.get.path, requireAuth, async (req, res) => {
    const user = await storage.getUser(Number(req.params.id));
    if (!user) return res.status(404).json({ message: "Not found" });
    res.json(user);
  });

  app.get(api.clients.getByPin.path, requireAuth, async (req, res) => {
    const user = await storage.getUserByPin(req.params.pin);
    if (!user) return res.status(404).json({ message: "Not found" });
    res.json(user);
  });

  app.post(api.clients.recharge.path, requireAdmin, async (req, res) => {
    try {
      const input = api.clients.recharge.input.parse(req.body);
      const user = await storage.updateUserBalance(Number(req.params.id), input.amount);
      await storage.createTransaction({
        userId: user.id,
        productId: null as any, // or make it optional in DB if it's recharge
        amount: input.amount,
      });
      res.json(user);
    } catch(err) {
      res.status(400).json({ message: "Bad request" });
    }
  });

  app.delete(api.clients.delete.path, requireAdmin, async (req, res) => {
    try {
      const id = Number(req.params.id);
      const user = await storage.getUser(id);
      if (!user) return res.status(404).json({ message: "Cliente non trovato" });
      if (user.role === 'admin') return res.status(400).json({ message: "Non è possibile eliminare un amministratore" });
      
      await storage.deleteUser(id);
      res.status(204).end();
    } catch (err) {
      console.error("Error deleting user:", err);
      res.status(500).json({ message: "Errore durante l'eliminazione del cliente" });
    }
  });

  app.get(api.products.list.path, async (req, res) => {
    const products = await storage.getProducts();
    res.json(products);
  });

  app.post(api.products.create.path, requireAdmin, async (req, res) => {
    const input = api.products.create.input.parse(req.body);
    const product = await storage.createProduct(input);
    res.status(201).json(product);
  });

  app.put(api.products.update.path, requireAdmin, async (req, res) => {
    const input = api.products.update.input.parse(req.body);
    const product = await storage.updateProduct(Number(req.params.id), input);
    if (!product) return res.status(404).json({ message: "Not found" });
    res.json(product);
  });

  app.delete(api.products.delete.path, requireAdmin, async (req, res) => {
    await storage.deleteProduct(Number(req.params.id));
    res.status(204).end();
  });

  app.get(api.transactions.list.path, requireAdmin, async (req, res) => {
    try {
      const txs = await storage.getTransactions();
      res.json(txs);
    } catch (err) {
      console.error("Error fetching transactions:", err);
      res.status(500).json({ message: "Error fetching transactions" });
    }
  });

  app.get(api.transactions.clientTransactions.path, requireAuth, async (req, res) => {
    if (req.session.role !== 'admin' && req.session.userId !== Number(req.params.id)) {
      return res.status(401).json({ message: "Unauthorized" });
    }
    const txs = await storage.getClientTransactions(Number(req.params.id));
    res.json(txs);
  });

  app.post(api.transactions.purchase.path, requireAuth, async (req, res) => {
    try {
      const input = api.transactions.purchase.input.parse(req.body);
      const client = await storage.getUser(input.clientId);
      if (!client) return res.status(404).json({ message: "Client not found" });

      let totalCost = 0;
      const products = [];
      for (const pid of input.productIds) {
        const prod = await storage.getProduct(pid);
        if (!prod) return res.status(404).json({ message: "Product not found" });
        totalCost += prod.price;
        products.push(prod);
      }

      if (client.balance < totalCost) {
        return res.status(400).json({ message: "Saldo insufficiente" });
      }

      const user = await storage.updateUserBalance(client.id, -totalCost);
      
      for (const p of products) {
        await storage.createTransaction({
          userId: client.id,
          productId: p.id,
          amount: -p.price,
        });
      }

      res.status(201).json({ success: true, message: "Purchase successful", newBalance: user.balance });
    } catch(err) {
      console.error(err);
      res.status(400).json({ message: "Bad request" });
    }
  });

  async function seed() {
    const users = await storage.getUsers();
    if (users.length === 0) {
      await storage.createUser({ username: "admin", pin: "admin", role: "admin" });
      await storage.createUser({ username: "Mario", pin: "1234", role: "client" });
      await storage.createUser({ username: "Luca", pin: "5678", role: "client" });
      
      const mario = await storage.getUserByUsername("Mario");
      if (mario) await storage.updateUserBalance(mario.id, 5000);
      const luca = await storage.getUserByUsername("Luca");
      if (luca) await storage.updateUserBalance(luca.id, 2000);

      await storage.createProduct({ name: "Caffè", price: 120 });
      await storage.createProduct({ name: "Cappuccino", price: 150 });
      await storage.createProduct({ name: "Birra", price: 300 });
      await storage.createProduct({ name: "Panino", price: 450 });
    }
  }
  seed().catch(console.error);

  return httpServer;
}
