import { Request, Response, NextFunction } from 'express';

export interface AppError extends Error {
  statusCode?: number;
}

export function errorHandler(
  err: AppError,
  _req: Request,
  res: Response,
  _next: NextFunction,
): void {
  console.error(
    JSON.stringify({
      event: 'http_error',
      requestId: res.getHeader('X-Request-Id'),
      name: err.name,
      code: (err as AppError & { code?: string }).code,
      ...(process.env.NODE_ENV === 'development' && { message: err.message }),
    }),
  );

  const code = (err as AppError & { code?: string }).code;
  const statusCode =
    code === 'P2002' || code === 'P2034'
      ? 409
      : code === 'P2025'
        ? 404
        : err.statusCode || (err as AppError & { status?: number }).status || 500;
  const message =
    code === 'P2034'
      ? 'Otra persona modificó estos datos. Recargá e intentá nuevamente.'
      : code === 'P2002'
        ? 'Ya existe un registro con esos datos'
        : statusCode === 500
          ? 'Error interno del servidor'
          : statusCode === 413
            ? 'El archivo supera el tamaño permitido'
            : err.message;

  res.status(statusCode).json({
    error: message,
    ...(process.env.NODE_ENV === 'development' && { details: err.stack }),
  });
}

export function notFoundHandler(_req: Request, res: Response): void {
  res.status(404).json({ error: 'Recurso no encontrado' });
}
