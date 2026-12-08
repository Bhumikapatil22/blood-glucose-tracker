import AppError from '../utils/AppError.js';

export function notFound(req, res, next) {
  next(new AppError(`Route not found: ${req.method} ${req.originalUrl}`, 404));
}

// Express recognises error handlers by their 4 parameters, so `next` must stay.
// eslint-disable-next-line no-unused-vars
export function errorHandler(err, req, res, next) {
  if (err instanceof AppError) return res.status(err.status).json({ message: err.message });

  // Malformed JSON body
  if (err.type === 'entity.parse.failed') return res.status(400).json({ message: 'Invalid JSON body.' });

  console.error(err); // unexpected: log details, but don't leak them to the client
  res.status(500).json({ message: 'Something went wrong. Please try again.' });
}
