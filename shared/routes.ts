import { z } from 'zod';
import { insertUserSchema, insertLocationSchema, users, locations, attendance } from './schema';

export const errorSchemas = {
  validation: z.object({
    message: z.string(),
    field: z.string().optional(),
  }),
  notFound: z.object({
    message: z.string(),
  }),
  forbidden: z.object({
    message: z.string(),
  }),
};

export const api = {
  auth: {
    login: {
      method: 'POST' as const,
      path: '/api/auth/login',
      input: z.object({ username: z.string(), password: z.string() }),
      responses: {
        200: z.custom<typeof users.$inferSelect>(),
        401: z.object({ message: z.string() }),
      },
    },
    logout: {
      method: 'POST' as const,
      path: '/api/auth/logout',
      responses: {
        200: z.void(),
      },
    },
    me: {
      method: 'GET' as const,
      path: '/api/user',
      responses: {
        200: z.custom<typeof users.$inferSelect>(),
        401: z.void(),
      },
    },
  },

  // Super Admin Routes
  admin: {
    employers: {
      list: {
        method: 'GET' as const,
        path: '/api/admin/employers',
        responses: {
          200: z.array(z.custom<typeof users.$inferSelect>()),
        },
      },
      create: {
        method: 'POST' as const,
        path: '/api/admin/employers',
        input: insertUserSchema,
        responses: {
          201: z.custom<typeof users.$inferSelect>(),
          400: errorSchemas.validation,
        },
      },
      delete: {
        method: 'DELETE' as const,
        path: '/api/admin/employers/:id',
        responses: {
          200: z.void(),
        },
      }
    }
  },

  // Employer Routes
  employer: {
    employees: {
      list: {
        method: 'GET' as const,
        path: '/api/employer/employees',
        responses: {
          200: z.array(z.custom<typeof users.$inferSelect>()),
        },
      },
      create: {
        method: 'POST' as const,
        path: '/api/employer/employees',
        input: insertUserSchema,
        responses: {
          201: z.custom<typeof users.$inferSelect>(),
          400: errorSchemas.validation,
        },
      },
      delete: {
        method: 'DELETE' as const,
        path: '/api/employer/employees/:id',
        responses: {
          200: z.void(),
        },
      }
    },
    locations: {
      list: {
        method: 'GET' as const,
        path: '/api/employer/locations',
        responses: {
          200: z.array(z.custom<typeof locations.$inferSelect>()),
        },
      },
      create: {
        method: 'POST' as const,
        path: '/api/employer/locations',
        input: insertLocationSchema.omit({ employerId: true }),
        responses: {
          201: z.custom<typeof locations.$inferSelect>(),
          400: errorSchemas.validation,
        },
      },
      delete: {
        method: 'DELETE' as const,
        path: '/api/employer/locations/:id',
        responses: {
          200: z.void(),
        },
      }
    },
    reports: {
      // Get all attendance for all employees
      list: {
        method: 'GET' as const,
        path: '/api/employer/reports',
        responses: {
          200: z.array(z.custom<typeof attendance.$inferSelect & { employeeName: string }>()),
        },
      },
    }
  },

  // Employee Routes
  attendance: {
    punch: {
      method: 'POST' as const,
      path: '/api/attendance/punch',
      input: z.object({ lat: z.number(), lng: z.number() }),
      responses: {
        200: z.custom<typeof attendance.$inferSelect>(),
        400: errorSchemas.validation, // Too far, already punched
      },
    },
    history: {
      method: 'GET' as const,
      path: '/api/attendance/history',
      responses: {
        200: z.array(z.custom<typeof attendance.$inferSelect>()),
      },
    },
    status: {
      method: 'GET' as const,
      path: '/api/attendance/status',
      responses: {
        200: z.object({
          punchedIn: z.boolean(),
          lastPunch: z.custom<typeof attendance.$inferSelect>().optional()
        })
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
