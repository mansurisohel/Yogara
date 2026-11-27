export class AppError extends Error {
  /**
   * @param {string} message     Human-readable message (safe to show to users).
   * @param {number} statusCode  HTTP status.
   * @param {string} [errorCode] Stable machine-readable code the client can branch on,
   *                             e.g. TOKEN_EXPIRED, INVALID_REFRESH_TOKEN.
   */
  constructor(message, statusCode, errorCode) {
    super(message);
    this.statusCode = statusCode;
    this.errorCode = errorCode;
    this.isOperational = true;
    Error.captureStackTrace(this, this.constructor);
  }
}

export const notFound = (req, res, next) => {
  const error = new AppError(`Not found: ${req.originalUrl}`, 404, 'NOT_FOUND');
  next(error);
};

export const errorHandler = (err, req, res, _next) => {
  let statusCode = err.statusCode || 500;
  let message = err.message || 'Internal Server Error';
  let code = err.errorCode;

  // Mongoose bad ObjectId
  if (err.name === 'CastError') {
    statusCode = 400;
    message = 'Invalid resource ID';
    code = 'INVALID_ID';
  }

  // Mongo duplicate key. Only a duplicate EMAIL on users means "account exists" - any other
  // unique index (including stale ones left over in an old database) must not be mislabelled.
  if (err.code === 11000) {
    statusCode = 409;
    const field = Object.keys(err.keyPattern || err.keyValue || {})[0];
    const where = /collection: (\S+) index: (\S+)/.exec(err.message || '');
    if (field === 'email' && /\.users\b/.test(where?.[1] || 'users')) {
      message = 'An account with this email already exists';
      code = 'EMAIL_TAKEN';
    } else {
      message = 'That record already exists. Please try again.';
      code = 'DUPLICATE';
      console.error(
        `[duplicate key] ${req.method} ${req.originalUrl} -> collection=${where?.[1] || '?'} index=${where?.[2] || '?'} ` +
          `key=${JSON.stringify(err.keyValue || {})}. If this index is not declared in a Mongoose schema it is stale: run "npm run db:indexes -- --fix".`
      );
    }
  }

  // Mongoose validation error
  if (err.name === 'ValidationError') {
    statusCode = 400;
    const messages = Object.values(err.errors).map((e) => e.message);
    message = messages.join('. ');
    code = 'VALIDATION_ERROR';
  }

  // JWT errors that reach here (protect() normally converts these itself)
  if (err.name === 'JsonWebTokenError') {
    statusCode = 401;
    message = 'Invalid token';
    code = 'INVALID_TOKEN';
  }

  if (err.name === 'TokenExpiredError') {
    statusCode = 401;
    message = 'Token expired';
    code = 'TOKEN_EXPIRED';
  }

  // Zod validation errors
  if (err.name === 'ZodError') {
    statusCode = 400;
    message = err.errors.map((e) => `${e.path.join('.') || 'value'}: ${e.message}`).join('. ');
    code = 'VALIDATION_ERROR';
  }

  // Malformed JSON body
  if (err.type === 'entity.parse.failed') {
    statusCode = 400;
    message = 'Request body is not valid JSON';
    code = 'BAD_JSON';
  }

  if (statusCode >= 500) {
    console.error(`[${req.method} ${req.originalUrl}]`, err);
    // Never leak internals for unexpected failures in production.
    if (process.env.NODE_ENV === 'production' && !err.isOperational) {
      message = 'Something went wrong on our side. Please try again.';
    }
  }

  const response = {
    success: false,
    message,
    ...(code && { code }),
    ...(err.details && { details: err.details }),
    ...(process.env.NODE_ENV === 'development' && { stack: err.stack }),
  };

  res.status(statusCode).json(response);
};
