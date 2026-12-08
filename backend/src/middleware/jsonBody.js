/** Express 5 leaves req.body undefined when no body is sent; give handlers an empty object so validators report a friendly 400. */
export default function ensureBody(req, res, next) {
  req.body ??= {};
  next();
}
