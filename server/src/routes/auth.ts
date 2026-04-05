/**
 * IAAPAS — Auth Routes & Controllers
 * Handles student/admin registration, login, token refresh, and password changes.
 */

import { Router, Request, Response } from 'express';
import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import { z } from 'zod';
import { executeQuery, executeDML } from '../db/connection';
import { authenticate, validate } from '../middleware/auth';
import { Student, Admin, TokenPayload } from '../types';

const router = Router();
const JWT_SECRET = process.env.JWT_SECRET || 'fallback-secret';
const JWT_REFRESH_SECRET = process.env.JWT_REFRESH_SECRET || 'fallback-refresh';
const BCRYPT_ROUNDS = parseInt(process.env.BCRYPT_ROUNDS || '12');

// In-memory set of invalidated refresh tokens (use Redis in production)
const invalidatedTokens = new Set<string>();

// ========================
// Validation Schemas
// ========================

const studentRegisterSchema = z.object({
  rollNumber: z.string().min(1).regex(/^[A-Z0-9]+$/, 'Roll number must be uppercase alphanumeric'),
  email: z.string().email('Invalid email address'),
  fullName: z.string().min(2, 'Name must be at least 2 characters'),
  password: z.string().min(8, 'Password must be at least 8 characters'),
  branchId: z.number().int().positive(),
  yearId: z.number().int().positive(),
  phone: z.string().optional(),
  gender: z.enum(['MALE', 'FEMALE', 'OTHER']).optional(),
});

const studentLoginSchema = z.object({
  email: z.string().email(),
  password: z.string().min(1),
});

const adminLoginSchema = z.object({
  username: z.string().min(1),
  password: z.string().min(1),
});

const changePasswordSchema = z.object({
  currentPassword: z.string().min(1),
  newPassword: z.string().min(8),
});

// ========================
// Helper: Generate Token Pair
// ========================

function generateTokens(payload: TokenPayload) {
  const accessToken = jwt.sign(payload, JWT_SECRET, { expiresIn: '7d' });
  const refreshToken = jwt.sign(payload, JWT_REFRESH_SECRET, { expiresIn: '30d' });
  return { accessToken, refreshToken };
}

// ========================
// POST /api/auth/student/register
// ========================
router.post('/student/register', validate(studentRegisterSchema), async (req: Request, res: Response) => {
  try {
    const { rollNumber, email, fullName, password, branchId, yearId, phone, gender } = req.body;

    // Check duplicates
    const existing = await executeQuery<any>(
      `SELECT student_id FROM STUDENT WHERE roll_number = :rollNumber OR email = :email`,
      { rollNumber, email }
    );
    if (existing.length > 0) {
      res.status(409).json({ error: { code: 'DUPLICATE', message: 'Roll number or email already registered' } });
      return;
    }

    // Hash password
    const passwordHash = await bcrypt.hash(password, BCRYPT_ROUNDS);

    // Insert student
    await executeDML(
      `INSERT INTO STUDENT (student_id, roll_number, email, full_name, password_hash, branch_id, year_id, phone, gender)
       VALUES (SEQ_STUDENT.NEXTVAL, :rollNumber, :email, :fullName, :passwordHash, :branchId, :yearId, :phone, :gender)`,
      { rollNumber, email, fullName, passwordHash, branchId, yearId, phone: phone || null, gender: gender || null }
    );

    res.status(201).json({ message: 'Registration successful' });
  } catch (err: any) {
    console.error('Registration error:', err);
    res.status(err.httpStatus || 500).json({ error: { code: err.code || 'SERVER_ERROR', message: err.message } });
  }
});

// ========================
// POST /api/auth/student/login
// ========================
router.post('/student/login', validate(studentLoginSchema), async (req: Request, res: Response) => {
  try {
    const { email, password } = req.body;

    const students = await executeQuery<Student>(
      `SELECT * FROM STUDENT WHERE email = :email`, { email }
    );
    if (students.length === 0) {
      res.status(401).json({ error: { code: 'INVALID_CREDENTIALS', message: 'Invalid email or password' } });
      return;
    }

    const student = students[0];
    if (student.isActive !== 1) {
      res.status(403).json({ error: { code: 'ACCOUNT_DISABLED', message: 'Account is deactivated' } });
      return;
    }

    const validPassword = await bcrypt.compare(password, student.passwordHash);
    if (!validPassword) {
      res.status(401).json({ error: { code: 'INVALID_CREDENTIALS', message: 'Invalid email or password' } });
      return;
    }

    // Update last login (triggers streak update)
    await executeDML(
      `UPDATE STUDENT SET last_login_at = SYSTIMESTAMP WHERE student_id = :id`,
      { id: student.studentId }
    );

    const payload: TokenPayload = { id: student.studentId, email: student.email, role: 'STUDENT' };
    const tokens = generateTokens(payload);

    const { passwordHash: _, ...safeStudent } = student;
    res.json({ ...tokens, student: safeStudent });
  } catch (err: any) {
    console.error('Login error:', err);
    res.status(500).json({ error: { code: 'SERVER_ERROR', message: err.message } });
  }
});

// ========================
// POST /api/auth/admin/login
// ========================
router.post('/admin/login', validate(adminLoginSchema), async (req: Request, res: Response) => {
  try {
    const { username, password } = req.body;

    const admins = await executeQuery<Admin>(
      `SELECT * FROM ADMIN WHERE username = :username`, { username }
    );
    if (admins.length === 0) {
      res.status(401).json({ error: { code: 'INVALID_CREDENTIALS', message: 'Invalid username or password' } });
      return;
    }

    const admin = admins[0];
    if (admin.isActive !== 1) {
      res.status(403).json({ error: { code: 'ACCOUNT_DISABLED', message: 'Account is deactivated' } });
      return;
    }

    const validPassword = await bcrypt.compare(password, admin.passwordHash);
    if (!validPassword) {
      res.status(401).json({ error: { code: 'INVALID_CREDENTIALS', message: 'Invalid username or password' } });
      return;
    }

    await executeDML(
      `UPDATE ADMIN SET last_login_at = SYSTIMESTAMP WHERE admin_id = :id`,
      { id: admin.adminId }
    );

    const payload: TokenPayload = { id: admin.adminId, email: admin.email, role: admin.role };
    const tokens = generateTokens(payload);

    const { passwordHash: _, ...safeAdmin } = admin;
    res.json({ ...tokens, admin: safeAdmin });
  } catch (err: any) {
    console.error('Admin login error:', err);
    res.status(500).json({ error: { code: 'SERVER_ERROR', message: err.message } });
  }
});

// ========================
// POST /api/auth/refresh
// ========================
router.post('/refresh', async (req: Request, res: Response) => {
  try {
    const { refreshToken } = req.body;
    if (!refreshToken) {
      res.status(400).json({ error: { code: 'MISSING_TOKEN', message: 'Refresh token required' } });
      return;
    }
    if (invalidatedTokens.has(refreshToken)) {
      res.status(401).json({ error: { code: 'TOKEN_REVOKED', message: 'Token has been revoked' } });
      return;
    }

    const decoded = jwt.verify(refreshToken, JWT_REFRESH_SECRET) as TokenPayload;
    const payload: TokenPayload = { id: decoded.id, email: decoded.email, role: decoded.role };
    const accessToken = jwt.sign(payload, JWT_SECRET, { expiresIn: '7d' });

    res.json({ accessToken });
  } catch (err: any) {
    res.status(401).json({ error: { code: 'INVALID_TOKEN', message: 'Invalid refresh token' } });
  }
});

// ========================
// POST /api/auth/logout
// ========================
router.post('/logout', authenticate, (req: Request, res: Response) => {
  const { refreshToken } = req.body;
  if (refreshToken) {
    invalidatedTokens.add(refreshToken);
  }
  res.json({ message: 'Logged out successfully' });
});

// ========================
// GET /api/auth/me
// ========================
router.get('/me', authenticate, async (req: Request, res: Response) => {
  try {
    if (!req.user) {
      res.status(401).json({ error: { code: 'UNAUTHORIZED', message: 'Not authenticated' } });
      return;
    }

    if (req.user.role === 'STUDENT') {
      const students = await executeQuery<Student>(
        `SELECT s.*, b.branch_name, b.branch_code, ay.year_label
         FROM STUDENT s JOIN BRANCH b ON s.branch_id = b.branch_id
         JOIN ACADEMIC_YEAR ay ON s.year_id = ay.year_id
         WHERE s.student_id = :id`, { id: req.user.id }
      );
      if (students.length === 0) { res.status(404).json({ error: { message: 'Student not found' } }); return; }
      const { passwordHash: _, ...safe } = students[0];
      res.json({ role: 'STUDENT', user: safe });
    } else {
      const admins = await executeQuery<Admin>(
        `SELECT * FROM ADMIN WHERE admin_id = :id`, { id: req.user.id }
      );
      if (admins.length === 0) { res.status(404).json({ error: { message: 'Admin not found' } }); return; }
      const { passwordHash: _, ...safe } = admins[0];
      res.json({ role: req.user.role, user: safe });
    }
  } catch (err: any) {
    res.status(500).json({ error: { code: 'SERVER_ERROR', message: err.message } });
  }
});

// ========================
// PATCH /api/auth/change-password
// ========================
router.patch('/change-password', authenticate, validate(changePasswordSchema), async (req: Request, res: Response) => {
  try {
    if (!req.user) { res.status(401).json({ error: { message: 'Not authenticated' } }); return; }
    const { currentPassword, newPassword } = req.body;

    const table = req.user.role === 'STUDENT' ? 'STUDENT' : 'ADMIN';
    const idCol = req.user.role === 'STUDENT' ? 'student_id' : 'admin_id';

    const rows = await executeQuery<any>(
      `SELECT password_hash FROM ${table} WHERE ${idCol} = :id`, { id: req.user.id }
    );
    if (rows.length === 0) { res.status(404).json({ error: { message: 'User not found' } }); return; }

    const valid = await bcrypt.compare(currentPassword, rows[0].passwordHash);
    if (!valid) { res.status(400).json({ error: { message: 'Current password is incorrect' } }); return; }

    const newHash = await bcrypt.hash(newPassword, BCRYPT_ROUNDS);
    await executeDML(
      `UPDATE ${table} SET password_hash = :hash WHERE ${idCol} = :id`,
      { hash: newHash, id: req.user.id }
    );

    res.json({ message: 'Password changed successfully' });
  } catch (err: any) {
    res.status(500).json({ error: { code: 'SERVER_ERROR', message: err.message } });
  }
});

export default router;
