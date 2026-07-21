/** Generic HTTP-facing error for domain failures outside the auth flow (404s, invalid state transitions, etc). */
export class AppError extends Error {
  constructor(message: string, public status = 400) {
    super(message);
  }
}
