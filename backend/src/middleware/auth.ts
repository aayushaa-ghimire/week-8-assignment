import { NextFunction, Request, Response } from 'express';
import jwt from 'jsonwebtoken';
import { AppError } from './errorHandler';

export interface AuthPayload {
  userId: string;
}

export interface AuthenticatedRequest extends Request {
  userId?: string;
}

export function extractToken(req: Request): string | null {
  const authHeader = req.headers.authorization;
  if (authHeader && authHeader.startsWith('Bearer ')) {
    const token = authHeader.slice(7).trim();
    if (token) return token;
  }

  const cookieToken = req.cookies?.token;
  if (typeof cookieToken === 'string' && cookieToken.trim()) {
    return cookieToken.trim();
  }

  return null;
}

export function requireAuth(req: AuthenticatedRequest, _res: Response, next: NextFunction): void {
  const token = extractToken(req);
  if (!token) {
    next(new AppError(401, 'Authentication required. Please sign in.', 'UNAUTHORIZED'));
    return;
  }

  const jwtSecret = process.env.JWT_SECRET;
  if (!jwtSecret) {
    next(new AppError(500, 'Server authentication configuration is missing.', 'INTERNAL_ERROR'));
    return;
  }

  try {
    const decoded = jwt.verify(token, jwtSecret) as AuthPayload;
    if (!decoded || typeof decoded.userId !== 'string') {
      next(new AppError(401, 'Invalid authentication token.', 'UNAUTHORIZED'));
      return;
    }
    req.userId = decoded.userId;
    next();
  } catch {
    next(new AppError(401, 'Session expired or invalid. Please sign in again.', 'UNAUTHORIZED'));
  }
}
