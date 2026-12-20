import { CookieOptions, NextFunction, Request, Response, Router } from 'express';
import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import { User } from '../models/User';
import { AuthenticatedRequest, requireAuth } from '../middleware/auth';
import { AppError } from '../middleware/errorHandler';

const router = Router();

const EMAIL_REGEX = /^\S+@\S+\.\S+$/;
const TOKEN_TTL_MS = 7 * 24 * 60 * 60 * 1000;

function signToken(userId: string): string {
  const secret = process.env.JWT_SECRET;
  if (!secret) {
    throw new AppError(500, 'Server authentication configuration is missing.', 'INTERNAL_ERROR');
  }
  return jwt.sign({ userId }, secret, { expiresIn: '7d' });
}

function getCookieOptions(): CookieOptions {
  const isProd = process.env.NODE_ENV === 'production';
  return {
    httpOnly: true,
    secure: isProd,
    sameSite: isProd ? 'none' : 'lax',
    maxAge: TOKEN_TTL_MS,
    path: '/',
  };
}

router.post('/signup', async (req: Request, res: Response, next: NextFunction) => {
  try {
    const { name, email, password } = req.body ?? {};

    if (typeof name !== 'string' || !name.trim()) {
      throw new AppError(400, 'Name is required.', 'VALIDATION_ERROR');
    }
    if (typeof email !== 'string' || !EMAIL_REGEX.test(email.trim())) {
      throw new AppError(400, 'A valid email address is required.', 'VALIDATION_ERROR');
    }
    if (typeof password !== 'string' || password.length < 6) {
      throw new AppError(400, 'Password must be at least 6 characters long.', 'VALIDATION_ERROR');
    }

    const normalizedEmail = email.trim().toLowerCase();
    const existing = await User.findOne({ email: normalizedEmail });
    if (existing) {
      throw new AppError(409, 'An account with this email already exists.', 'CONFLICT');
    }

    const passwordHash = await bcrypt.hash(password, 10);
    const user = await User.create({
      name: name.trim(),
      email: normalizedEmail,
      passwordHash,
    });

    const userJson = user.toJSON();
    const token = signToken(String(userJson.id));

    res.cookie('token', token, getCookieOptions());
    res.status(201).json({ user: userJson, token });
  } catch (err) {
    next(err);
  }
});

router.post('/login', async (req: Request, res: Response, next: NextFunction) => {
  try {
    const { email, password } = req.body ?? {};

    if (typeof email !== 'string' || !email.trim()) {
      throw new AppError(400, 'Email is required.', 'VALIDATION_ERROR');
    }
    if (typeof password !== 'string' || !password) {
      throw new AppError(400, 'Password is required.', 'VALIDATION_ERROR');
    }

    const normalizedEmail = email.trim().toLowerCase();
    const user = await User.findOne({ email: normalizedEmail });
    if (!user) {
      throw new AppError(401, 'Invalid email or password.', 'INVALID_CREDENTIALS');
    }

    const isMatch = await bcrypt.compare(password, user.passwordHash);
    if (!isMatch) {
      throw new AppError(401, 'Invalid email or password.', 'INVALID_CREDENTIALS');
    }

    const userJson = user.toJSON();
    const token = signToken(String(userJson.id));

    res.cookie('token', token, getCookieOptions());
    res.status(200).json({ user: userJson, token });
  } catch (err) {
    next(err);
  }
});

router.post('/logout', (_req: Request, res: Response) => {
  const isProd = process.env.NODE_ENV === 'production';
  res.clearCookie('token', {
    httpOnly: true,
    secure: isProd,
    sameSite: isProd ? 'none' : 'lax',
    path: '/',
  });
  res.status(200).json({ message: 'Logged out successfully.' });
});

router.get('/me', requireAuth, async (req: AuthenticatedRequest, res: Response, next: NextFunction) => {
  try {
    const user = await User.findById(req.userId);
    if (!user) {
      throw new AppError(401, 'User account not found.', 'UNAUTHORIZED');
    }
    res.status(200).json({ user: user.toJSON() });
  } catch (err) {
    next(err);
  }
});

export default router;
