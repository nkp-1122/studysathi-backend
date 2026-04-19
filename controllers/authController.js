import bcrypt from 'bcryptjs';
import crypto from 'crypto';
import jwt from 'jsonwebtoken';
import User from '../models/User.js';
import { isEmailServiceConfigured, sendPasswordResetCodeEmail } from '../utils/emailService.js';

const RESET_CODE_TTL_MS = 10 * 60 * 1000;

const getAdminEmails = () =>
  (process.env.ADMIN_EMAILS || 'studysathi@gmail.com,admin@studysathi.com')
    .split(',')
    .map((email) => email.trim().toLowerCase())
    .filter(Boolean);

const generateToken = (user) =>
  jwt.sign(
    { id: user._id, name: user.name, email: user.email, isAdmin: user.isAdmin },
    process.env.JWT_SECRET || 'studysathi_secret',
    { expiresIn: '7d' }
  );

export const registerUser = async (req, res) => {
  try {
    const name = typeof req.body?.name === 'string' ? req.body.name.trim() : '';
    const email = typeof req.body?.email === 'string' ? req.body.email.trim() : '';
    const password = typeof req.body?.password === 'string' ? req.body.password : '';

    if (!name || !email || !password.trim()) {
      return res.status(400).json({ message: 'All fields are required' });
    }

    const normalizedEmail = email.trim().toLowerCase();
    const existingUser = await User.findOne({ email: normalizedEmail });
    if (existingUser) {
      return res.status(400).json({ message: 'User already exists' });
    }

    const hashedPassword = await bcrypt.hash(password, 10);
    const isAdmin = getAdminEmails().includes(normalizedEmail);
    const user = await User.create({ name, email: normalizedEmail, password: hashedPassword, isAdmin });

    return res.status(201).json({
      token: generateToken(user),
      user: {
        id: user._id,
        name: user.name,
        email: user.email,
        isAdmin: user.isAdmin,
      },
    });
  } catch (error) {
    return res.status(500).json({ message: 'Registration failed', error: error.message });
  }
};

export const loginUser = async (req, res) => {
  try {
    const email = typeof req.body?.email === 'string' ? req.body.email.trim() : '';
    const password = typeof req.body?.password === 'string' ? req.body.password : '';

    if (!email || !password.trim()) {
      return res.status(400).json({ message: 'Email and password are required' });
    }

    const normalizedEmail = email.trim().toLowerCase();
    const user = await User.findOne({ email: normalizedEmail });
    if (!user) {
      return res.status(400).json({ message: 'No account found with this email. Please sign up first.' });
    }

    if (!user.isAdmin && getAdminEmails().includes(user.email.toLowerCase())) {
      user.isAdmin = true;
      await user.save();
    }

    const isMatch = await bcrypt.compare(password, user.password);
    if (!isMatch) {
      return res.status(400).json({ message: 'Incorrect password. Try again or use Forgot Password.' });
    }

    return res.json({
      token: generateToken(user),
      user: {
        id: user._id,
        name: user.name,
        email: user.email,
        isAdmin: user.isAdmin,
      },
    });
  } catch (error) {
    return res.status(500).json({ message: 'Login failed', error: error.message });
  }
};

const hashResetCode = (code) => crypto.createHash('sha256').update(code).digest('hex');

export const requestPasswordResetCode = async (req, res) => {
  try {
    const email = typeof req.body?.email === 'string' ? req.body.email.trim() : '';

    if (!email) {
      return res.status(400).json({ message: 'Email is required' });
    }

    if (!isEmailServiceConfigured()) {
      return res.json({
        success: false,
        message: 'Password reset email is not configured yet. Add SMTP settings in backend/.env first.',
      });
    }

    const normalizedEmail = email.toLowerCase();
    const user = await User.findOne({ email: normalizedEmail });

    if (!user) {
      return res.json({
        success: true,
        message: 'If this email is registered, a reset code has been sent.',
      });
    }

    const resetCode = String(crypto.randomInt(100000, 1000000));
    user.passwordResetCodeHash = hashResetCode(resetCode);
    user.passwordResetExpiresAt = new Date(Date.now() + RESET_CODE_TTL_MS);
    await user.save();

    try {
      await sendPasswordResetCodeEmail({
        to: user.email,
        name: user.name,
        code: resetCode,
      });
    } catch (error) {
      user.passwordResetCodeHash = '';
      user.passwordResetExpiresAt = null;
      await user.save();
      throw error;
    }

    return res.json({
      success: true,
      message: 'Verification code sent to your email.',
    });
  } catch (error) {
    return res.status(500).json({ message: error.message || 'Unable to send reset code', error: error.message });
  }
};

export const resetPasswordWithCode = async (req, res) => {
  try {
    const email = typeof req.body?.email === 'string' ? req.body.email.trim() : '';
    const code = typeof req.body?.code === 'string' ? req.body.code.trim() : '';
    const password = typeof req.body?.password === 'string' ? req.body.password : '';

    if (!email || !code || !password.trim()) {
      return res.status(400).json({ message: 'Email, code, and new password are required' });
    }

    const normalizedEmail = email.toLowerCase();
    const user = await User.findOne({ email: normalizedEmail });

    if (
      !user ||
      !user.passwordResetCodeHash ||
      !user.passwordResetExpiresAt ||
      user.passwordResetExpiresAt.getTime() < Date.now() ||
      user.passwordResetCodeHash !== hashResetCode(code)
    ) {
      return res.status(400).json({ message: 'Invalid or expired reset code' });
    }

    user.password = await bcrypt.hash(password, 10);
    user.passwordResetCodeHash = '';
    user.passwordResetExpiresAt = null;

    if (!user.isAdmin && getAdminEmails().includes(normalizedEmail)) {
      user.isAdmin = true;
    }

    await user.save();

    return res.json({ message: 'Password reset successful. Please login with your new password.' });
  } catch (error) {
    return res.status(500).json({ message: 'Password reset failed', error: error.message });
  }
};

export const getUsers = async (_req, res) => {
  try {
    const adminEmails = getAdminEmails();
    const users = await User.find(
      { email: { $nin: adminEmails } },
      'name email isAdmin createdAt'
    ).sort({ createdAt: -1 });
    return res.json(users);
  } catch (error) {
    return res.status(500).json({ message: 'Unable to fetch users', error: error.message });
  }
};
