import jwt from 'jsonwebtoken';
import { env } from '../config/env.js';
import { User } from '../models/index.js';
import { AppError } from '../utils/AppError.js';
import { asyncHandler } from '../utils/asyncHandler.js';

export const AUTH_COOKIE_NAME = 'khatamate_token';

/**
 * Verifies the JWT from the httpOnly cookie and attaches the user to req.user.
 */
export const requireAuth = asyncHandler(async (req, _res, next) => {
  const token = req.cookies?.[AUTH_COOKIE_NAME];

  if (!token) {
    throw new AppError('Authentication required', 401);
  }

  let decoded;
  try {
    decoded = jwt.verify(token, env.jwtSecret);
  } catch {
    throw new AppError('Invalid or expired authentication token', 401);
  }

  const user = await User.findById(decoded.sub);
  if (!user) {
    throw new AppError('User account no longer exists', 401);
  }

  req.user = user;
  next();
});
