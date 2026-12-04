import jwt from 'jsonwebtoken';
import crypto from 'node:crypto';
import { User } from '../models/User.js';
import { httpError } from '../middleware/errors.js';
import { sendEmail } from '../services/notifications.js';

function createToken(user) {
  if (!process.env.JWT_SECRET || process.env.JWT_SECRET.length < 32) {
    throw new Error('JWT_SECRET must be set to a random value of at least 32 characters.');
  }
  return jwt.sign({ sub: user._id.toString(), role: user.role }, process.env.JWT_SECRET, { expiresIn: process.env.JWT_EXPIRES_IN || '7d' });
}

function publicUser(user) {
  const result = user.toJSON();
  delete result.password;
  return result;
}

export async function register(req, res, next) {
  try {
    const { name, email, password, studentId } = req.body;
    if (!name?.trim() || !email?.trim() || !password) throw httpError(400, 'Name, email, and password are required.');
    if (password.length < 8) throw httpError(400, 'Password must be at least 8 characters.');
    const user = await User.create({ name: name.trim(), email: email.trim().toLowerCase(), password, studentId: studentId?.trim() || undefined, role: 'student' });
    res.status(201).json({ token: createToken(user), user: publicUser(user) });
  } catch (error) { next(error); }
}

export async function login(req, res, next) {
  try {
    const { email, password } = req.body;
    if (!email || !password) throw httpError(400, 'Email and password are required.');
    const user = await User.findOne({ email: email.trim().toLowerCase() }).select('+password').populate('department', 'name code');
    if (!user || !(await user.verifyPassword(password))) throw httpError(401, 'Email or password is incorrect.');
    if (!user.active) throw httpError(403, 'This account has been disabled. Contact campus support.');
    res.json({ token: createToken(user), user: publicUser(user) });
  } catch (error) { next(error); }
}

export async function me(req, res) {
  res.json({ user: publicUser(req.user) });
}

export async function updateProfile(req, res, next) {
  try {
    const name = req.body.name?.trim();
    if (!name || name.length < 2 || name.length > 80) throw httpError(400, 'Name must be between 2 and 80 characters.');
    req.user.name = name;
    await req.user.save();
    res.json({ user: publicUser(req.user) });
  } catch (error) { next(error); }
}

export async function forgotPassword(req, res, next) {
  try {
    const email = typeof req.body.email === 'string' ? req.body.email.trim().toLowerCase() : '';
    if (!email) throw httpError(400, 'Email is required.');

    const user = await User.findOne({ email }).select('+passwordResetTokenHash +passwordResetExpires');
    if (user?.active) {
      const token = crypto.randomBytes(32).toString('hex');
      user.passwordResetTokenHash = crypto.createHash('sha256').update(token).digest('hex');
      user.passwordResetExpires = new Date(Date.now() + 60 * 60 * 1000);
      await user.save();

      const baseUrl = process.env.CLIENT_ORIGIN?.split(',')[0]?.trim() || 'http://localhost:5173';
      await sendEmail(
        user.email,
        'Reset your Smart Campus password',
        `Reset your password using this link (valid for 1 hour): ${baseUrl}/reset-password/${token}`,
      );
    }

    res.json({ message: 'If that account exists, a password-reset link has been sent.' });
  } catch (error) { next(error); }
}

export async function resetPassword(req, res, next) {
  try {
    const { token, password } = req.body;
    if (typeof token !== 'string' || !token) throw httpError(400, 'The password-reset token is required.');
    if (typeof password !== 'string' || password.length < 8) throw httpError(400, 'Password must be at least 8 characters.');

    const tokenHash = crypto.createHash('sha256').update(token).digest('hex');
    const user = await User.findOne({
      passwordResetTokenHash: tokenHash,
      passwordResetExpires: { $gt: new Date() },
    }).select('+passwordResetTokenHash +passwordResetExpires');
    if (!user) throw httpError(400, 'This password-reset link is invalid or has expired.');

    user.password = password;
    user.passwordResetTokenHash = undefined;
    user.passwordResetExpires = undefined;
    await user.save();
    res.json({ message: 'Your password has been reset. Please sign in.' });
  } catch (error) { next(error); }
}
