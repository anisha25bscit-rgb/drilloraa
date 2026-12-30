import { HttpError } from '../utils/http.js';

export function notFound(req, _res, next) {
  next(new HttpError(404, `API route not found: ${req.method} ${req.originalUrl}`));
}

export function errorHandler(error, _req, res, _next) {
  let status = error.status || 500;
  let message = error.message || 'Something went wrong on the server.';

  if (error.name === 'ValidationError') {
    status = 400;
    const first = Object.values(error.errors || {})[0];
    message = first?.message ? first.message.replace(/^Path `.*?`\s*/i, '') : 'Please check the submitted details.';
  }

  if (error.name === 'CastError') {
    status = 404;
    message = 'The requested record could not be found.';
  }

  if (error.code === 11000) {
    status = 409;
    const field = Object.keys(error.keyPattern || {})[0] || 'field';
    message = `An account with this ${field} already exists.`;
  }

  if (status >= 500) {
    console.error('[api] Unhandled error:', error);
  }

  res.status(status).json({ message });
}
