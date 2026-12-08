/** An error with an HTTP status that is safe to show to the client. */
export default class AppError extends Error {
  constructor(message, status = 400) {
    super(message);
    this.status = status;
  }
}
