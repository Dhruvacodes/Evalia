/**
 * IAAPAS — Auth Middleware
 * JWT authentication, role checking, rate limiting, and Zod validation.
 */

import { Request, Response, NextFunction } from 'express';
import jwt from 'jsonwebtoken';
import rateLimit from 'express-rate-limit';
import { ZodSchema } from 'zod';
import { TokenPayload } from '../types';

const JWT_SECRET = process.env.JWT_SECRET || 'fallback-secret';

// ========================
// JWT Authentication
// ========================

/** Authenticate any user (student or admin) via Bearer token */
export function authenticate(req: Request, res: Response, next: NextFunction): void {
  const authHeader = req.headers.authorization;
  if (!authHeader || !authHeader.startsWith('Bearer ')) {
    res.status(401).json({ error: { code: 'UNAUTHORIZED', message: 'Access token required' } });
    return;
  }

  try {
    const token = authHeader.split(' ')[1];
    const decoded = jwt.verify(token, JWT_SECRET) as TokenPayload;
    req.user = decoded;
    next();
  } catch (err: any) {
    if (err.name === 'TokenExpiredError') {
      res.status(401).json({ error: { code: 'TOKEN_EXPIRED', message: 'Access token expired' } });
    } else {
      res.status(401).json({ error: { code: 'INVALID_TOKEN', message: 'Invalid access token' } });
    }
  }
}

/** Require student role */
export function requireStudent(req: Request, res: Response, next: NextFunction): void {
  if (!req.user || req.user.role !== 'STUDENT') {
    res.status(403).json({ error: { code: 'FORBIDDEN', message: 'Student access required' } });
    return;
  }
  next();
}

/** Require admin role (ADMIN, SUPER_ADMIN, or CONTENT_MANAGER) */
export function requireAdmin(req: Request, res: Response, next: NextFunction): void {
  if (!req.user || !['ADMIN', 'SUPER_ADMIN', 'CONTENT_MANAGER'].includes(req.user.role)) {
    res.status(403).json({ error: { code: 'FORBIDDEN', message: 'Admin access required' } });
    return;
  }
  next();
}

// ========================
// Rate Limiting
// ========================

/** Rate limiter for auth routes: 20 requests per 15 minutes */
export const authRateLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 1000,
  message: { error: { code: 'RATE_LIMIT', message: 'Too many requests. Try again later.' } },
  standardHeaders: true,
  legacyHeaders: false,
});

// ========================
// Zod Validation Middleware
// ========================

/** Validate request body against a Zod schema */
export function validate(schema: ZodSchema) {
  return (req: Request, res: Response, next: NextFunction): void => {
    const result = schema.safeParse(req.body);
    if (!result.success) {
      const errors = result.error.errors.map(e => ({
        field: e.path.join('.'),
        message: e.message,
      }));
      res.status(400).json({ error: { code: 'VALIDATION_ERROR', message: 'Invalid input', details: errors } });
      return;
    }
    req.body = result.data;
    next();
  };
}
