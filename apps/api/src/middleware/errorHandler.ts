import type { NextFunction, Request, Response } from 'express';

export class AppError extends Error {
  constructor(
    public statusCode: number,
    message: string,
    public code = 'APP_ERROR',
    public details?: unknown
  ) {
    super(message);
    this.name = 'AppError';
  }
}

export function asyncHandler(
  fn: (req: Request, res: Response, next: NextFunction) => Promise<void>
) {
  return (req: Request, res: Response, next: NextFunction) => {
    Promise.resolve(fn(req, res, next)).catch(next);
  };
}

export function errorHandler(
  err: unknown,
  _req: Request,
  res: Response,
  _next: NextFunction
): void {
  if (err instanceof AppError) {
    res.status(err.statusCode).json({
      error: err.message,
      code: err.code,
      ...(err.details ? { details: err.details } : {}),
    });
    return;
  }

  const errName = err instanceof Error ? err.name : '';
  const errMsg = err instanceof Error ? err.message : '';
  if (
    errName === 'PrismaClientInitializationError' ||
    errMsg.includes("Can't reach database server") ||
    errMsg.includes('ECONNREFUSED')
  ) {
    res.status(503).json({
      error:
        'Database is not running yet. Start Docker Desktop (`docker compose up -d`) or add a Neon DATABASE_URL in .env.',
      code: 'DATABASE_UNAVAILABLE',
    });
    return;
  }

  console.error('[ApplyAtlas API Error]', err);
  res.status(500).json({
    error: 'An unexpected server error occurred. Your draft has not been discarded.',
    code: 'INTERNAL_SERVER_ERROR',
  });
}
