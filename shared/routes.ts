import { z } from 'zod';
import { insertUserSchema, insertProductSchema, insertTransactionSchema, users, products, transactions } from './schema';

export const errorSchemas = {
  validation: z.object({
    message: z.string(),
    field: z.string().optional(),
  }),
  notFound: z.object({
    message: z.string(),
  }),
  internal: z.object({
    message: z.string(),
  }),
  unauthorized: z.object({
    message: z.string(),
  }),
  badRequest: z.object({
    message: z.string(),
  })
};

const userResponseSchema = z.custom<typeof users.$inferSelect>();
const productResponseSchema = z.custom<typeof products.$inferSelect>();
const transactionResponseSchema = z.any(); // We return joined data

export const api = {
  auth: {
    clientLogin: {
      method: 'POST' as const,
      path: '/api/auth/client-login' as const,
      input: z.object({ pin: z.string() }),
      responses: {
        200: userResponseSchema,
        401: errorSchemas.unauthorized,
      }
    },
    adminLogin: {
      method: 'POST' as const,
      path: '/api/auth/admin-login' as const,
      input: z.object({ username: z.string(), password: z.string() }),
      responses: {
        200: userResponseSchema,
        401: errorSchemas.unauthorized,
      }
    },
    logout: {
      method: 'POST' as const,
      path: '/api/auth/logout' as const,
      responses: {
        200: z.object({ message: z.string() }),
      }
    },
    me: {
      method: 'GET' as const,
      path: '/api/auth/me' as const,
      responses: {
        200: userResponseSchema,
        401: errorSchemas.unauthorized,
      }
    },
    changePassword: {
      method: 'POST' as const,
      path: '/api/auth/change-password' as const,
      input: z.object({ password: z.string().min(4) }),
      responses: {
        200: z.object({ message: z.string() }),
        401: errorSchemas.unauthorized,
      }
    }
  },
  clients: {
    list: {
      method: 'GET' as const,
      path: '/api/clients' as const,
      responses: {
        200: z.array(userResponseSchema),
        401: errorSchemas.unauthorized,
      }
    },
    get: {
      method: 'GET' as const,
      path: '/api/clients/:id' as const,
      responses: {
        200: userResponseSchema,
        404: errorSchemas.notFound,
      }
    },
    getByPin: {
      method: 'GET' as const,
      path: '/api/clients/pin/:pin' as const,
      responses: {
        200: userResponseSchema,
        404: errorSchemas.notFound,
      }
    },
    create: {
      method: 'POST' as const,
      path: '/api/clients' as const,
      input: insertUserSchema,
      responses: {
        201: userResponseSchema,
        400: errorSchemas.validation,
        401: errorSchemas.unauthorized,
      }
    },
    recharge: {
      method: 'POST' as const,
      path: '/api/clients/:id/recharge' as const,
      input: z.object({ amount: z.number().int().positive() }), // Amount in cents
      responses: {
        200: userResponseSchema,
        400: errorSchemas.badRequest,
        404: errorSchemas.notFound,
      }
    },
    delete: {
      method: 'DELETE' as const,
      path: '/api/clients/:id' as const,
      responses: {
        204: z.void(),
        404: errorSchemas.notFound,
        401: errorSchemas.unauthorized,
      }
    }
  },
  products: {
    list: {
      method: 'GET' as const,
      path: '/api/products' as const,
      responses: {
        200: z.array(productResponseSchema),
      }
    },
    create: {
      method: 'POST' as const,
      path: '/api/products' as const,
      input: insertProductSchema,
      responses: {
        201: productResponseSchema,
        400: errorSchemas.validation,
      }
    },
    update: {
      method: 'PUT' as const,
      path: '/api/products/:id' as const,
      input: insertProductSchema.partial(),
      responses: {
        200: productResponseSchema,
        400: errorSchemas.validation,
        404: errorSchemas.notFound,
      }
    },
    delete: {
      method: 'DELETE' as const,
      path: '/api/products/:id' as const,
      responses: {
        204: z.void(),
        404: errorSchemas.notFound,
      }
    }
  },
  transactions: {
    list: {
      method: 'GET' as const,
      path: '/api/transactions' as const,
      responses: {
        200: z.array(transactionResponseSchema),
      }
    },
    clientTransactions: {
      method: 'GET' as const,
      path: '/api/clients/:id/transactions' as const,
      responses: {
        200: z.array(transactionResponseSchema),
      }
    },
    purchase: {
      method: 'POST' as const,
      path: '/api/transactions/purchase' as const,
      input: z.object({
        clientId: z.number(),
        productIds: z.array(z.number()),
      }),
      responses: {
        201: z.object({ success: z.boolean(), message: z.string(), newBalance: z.number() }),
        400: errorSchemas.badRequest, // Insufficient balance
        404: errorSchemas.notFound, // Client or product not found
      }
    }
  }
};

export function buildUrl(path: string, params?: Record<string, string | number>): string {
  let url = path;
  if (params) {
    Object.entries(params).forEach(([key, value]) => {
      if (url.includes(`:${key}`)) {
        url = url.replace(`:${key}`, String(value));
      }
    });
  }
  return url;
}
