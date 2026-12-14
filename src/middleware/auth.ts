import { NextFunction, Request, Response } from 'express';
import jwt from 'jsonwebtoken';
import { jwtSecret } from '../config';
import { Role } from '../types';

export interface TokenPayload {
  id: number;
  role: Role;
}

declare global {
  namespace Express {
    interface Request {
      user: TokenPayload;
    }
  }
}

export function auth(req: Request, res: Response, next: NextFunction) {
  const token = (req.headers.authorization || '').replace('Bearer ', '');
  try {
    req.user = jwt.verify(token, jwtSecret) as TokenPayload;
    next();
  } catch (err) {
    res.status(401).json({ message: 'Please log in again' });
  }
}

export function allow(...roles: Role[]) {
  return (req: Request, res: Response, next: NextFunction) => {
    if (!roles.includes(req.user.role)) {
      res.status(403).json({ message: 'You do not have access to this' });
      return;
    }
    next();
  };
}
