import { Request, Response, NextFunction } from 'express';
import jwt from 'jsonwebtoken';
import { ENV } from '../config/env';
import { db } from '../db/database';
import { UserEntity } from '../db/schema';
import { UserRole } from '../config/constants';

export interface AuthenticatedRequest extends Request {
  user?: UserEntity;
}

export function authenticateToken(req: AuthenticatedRequest, res: Response, next: NextFunction) {
  const authHeader = req.headers['authorization'];
  const token = authHeader && authHeader.startsWith('Bearer ') ? authHeader.substring(7) : null;

  if (!token) {
    res.status(401).json({
      success: false,
      error: { code: 'UNAUTHORIZED', message: 'Authentication required. No bearer token provided.' }
    });
    return;
  }

  try {
    const payload = jwt.verify(token, ENV.JWT_SECRET) as { userId: string; role: UserRole };
    const user = db.findById('users', payload.userId);

    if (!user || user.status === 'SUSPENDED') {
      res.status(401).json({
        success: false,
        error: { code: 'INVALID_USER', message: 'User account is inactive or not found.' }
      });
      return;
    }

    req.user = user;
    next();
  } catch (err: any) {
    res.status(401).json({
      success: false,
      error: { code: 'INVALID_TOKEN', message: 'Invalid or expired session token.' }
    });
  }
}

export function optionalAuth(req: AuthenticatedRequest, res: Response, next: NextFunction) {
  const authHeader = req.headers['authorization'];
  const token = authHeader && authHeader.startsWith('Bearer ') ? authHeader.substring(7) : null;
  if (!token) return next();

  try {
    const payload = jwt.verify(token, ENV.JWT_SECRET) as { userId: string; role: UserRole };
    const user = db.findById('users', payload.userId);
    if (user && user.status !== 'SUSPENDED') {
      req.user = user;
    }
  } catch {
    // Continue without user
  }
  next();
}

export function requireRole(...roles: UserRole[]) {
  return (req: AuthenticatedRequest, res: Response, next: NextFunction) => {
    if (!req.user) {
      res.status(401).json({
        success: false,
        error: { code: 'UNAUTHORIZED', message: 'Authentication required.' }
      });
      return;
    }

    if (!roles.includes(req.user.role)) {
      res.status(403).json({
        success: false,
        error: {
          code: 'FORBIDDEN',
          message: `Access denied. Requires one of roles: [${roles.join(', ')}]. Current role: ${req.user.role}`
        }
      });
      return;
    }

    next();
  };
}
