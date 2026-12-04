export function notFound(req, res) {
  res.status(404).json({ message: `No route found for ${req.method} ${req.path}.` });
}

export function errorHandler(error, _req, res, _next) {
  if (error?.name === 'MulterError') return res.status(400).json({ message: error.code === 'LIMIT_FILE_SIZE' ? 'Image must be 5 MB or smaller.' : error.message });
  if (error?.name === 'ValidationError') return res.status(400).json({ message: Object.values(error.errors).map((item) => item.message).join(' ') });
  if (error?.code === 11000) return res.status(409).json({ message: 'That email or identifier is already in use.' });
  if (error?.name === 'CastError') return res.status(400).json({ message: 'That request identifier is not valid.' });
  const status = error.status || 500;
  if (status >= 500) console.error(error);
  res.status(status).json({ message: status >= 500 ? 'Something went wrong on our end. Please try again.' : error.message });
}

export function httpError(status, message) {
  const error = new Error(message);
  error.status = status;
  return error;
}
