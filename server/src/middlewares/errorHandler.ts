import { NextFunction, Request, Response } from 'express';
import { ZodError } from 'zod';

export class AppError extends Error {
  public readonly statusCode: number;

  constructor(message: string, statusCode = 500) {
    super(message);
    this.statusCode = statusCode;
    this.name = 'AppError';
  }
}

export function notFoundHandler(_req: Request, res: Response): void {
  res.status(404).json({ error: 'Route not found' });
}

export function errorHandler(
  err: unknown,
  _req: Request,
  res: Response,
  _next: NextFunction,
): void {
  if (err instanceof AppError) {
    res.status(err.statusCode).json({ error: err.message });
    return;
  }

  if (err instanceof ZodError) {
    res.status(400).json({
      error: 'Validation error',
      details: err.issues.map((issue) => ({
        path: issue.path.join('.'),
        message: issue.message,
      })),
    });
    return;
  }

  const mysqlError = err as { code?: string; message?: string };
  if (mysqlError?.code === 'ER_DUP_ENTRY') {
    res.status(409).json({ error: 'Duplicate entry violates unique constraint' });
    return;
  }
  if (mysqlError?.code === 'ER_NO_REFERENCED_ROW_2') {
    res.status(400).json({ error: 'Referenced record does not exist' });
    return;
  }
  if (mysqlError?.code === 'ER_ROW_IS_REFERENCED_2') {
    res.status(409).json({ error: 'Cannot delete record because it is referenced by other data' });
    return;
  }

  console.error('Unhandled error:', err);
  res.status(500).json({ error: 'Internal server error' });
}
