import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import { ResultSetHeader, RowDataPacket } from 'mysql2';
import { pool } from '../config/db.js';
import { env } from '../config/env.js';
import { AppError } from '../middlewares/errorHandler.js';
import { AuthUser, UserRole } from '../types/models.js';

export interface RegisterInput {
  first_name: string;
  last_name: string;
  email: string;
  password: string;
  phone?: string | null;
}

export interface LoginInput {
  email: string;
  password: string;
}

export interface AuthResponse {
  token: string;
  user: AuthUser;
}

function signToken(user: AuthUser): string {
  return jwt.sign(user, env.JWT_SECRET, {
    expiresIn: env.JWT_EXPIRES_IN as jwt.SignOptions['expiresIn'],
  });
}

export async function register(input: RegisterInput): Promise<AuthResponse> {
  const email = input.email.trim().toLowerCase();
  const [existing] = await pool.query<RowDataPacket[]>(
    'SELECT id FROM customers WHERE email = ?',
    [email],
  );
  if (existing.length > 0) {
    throw new AppError('An account with this email already exists', 409);
  }

  const passwordHash = await bcrypt.hash(input.password, 10);
  const role: UserRole = 'customer';

  const [result] = await pool.query<ResultSetHeader>(
    `INSERT INTO customers (first_name, last_name, email, phone, password_hash, role)
     VALUES (?, ?, ?, ?, ?, ?)`,
    [
      input.first_name.trim(),
      input.last_name.trim(),
      email,
      input.phone?.trim() || null,
      passwordHash,
      role,
    ],
  );

  const user: AuthUser = {
    id: result.insertId,
    first_name: input.first_name.trim(),
    last_name: input.last_name.trim(),
    email,
    role,
  };

  return { token: signToken(user), user };
}

export async function login(input: LoginInput): Promise<AuthResponse> {
  const email = input.email.trim().toLowerCase();
  const [rows] = await pool.query<RowDataPacket[]>(
    `SELECT id, first_name, last_name, email, password_hash, role
     FROM customers
     WHERE email = ?`,
    [email],
  );

  if (rows.length === 0) {
    throw new AppError('Invalid email or password', 401);
  }

  const row = rows[0] as {
    id: number;
    first_name: string;
    last_name: string;
    email: string;
    password_hash: string | null;
    role: UserRole;
  };

  if (!row.password_hash) {
    throw new AppError('This account does not have password login enabled', 401);
  }

  const valid = await bcrypt.compare(input.password, row.password_hash);
  if (!valid) {
    throw new AppError('Invalid email or password', 401);
  }

  const user: AuthUser = {
    id: row.id,
    first_name: row.first_name,
    last_name: row.last_name,
    email: row.email,
    role: row.role,
  };

  return { token: signToken(user), user };
}
