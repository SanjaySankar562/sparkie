/** An error with a safe, user-facing message and an HTTP status for the API response. */
export class PublicError extends Error {
  readonly status: 400 | 401 | 404 | 422 | 429 | 502 | 503 | 504;
  readonly code: string;
  constructor(status: PublicError['status'], code: string, message: string) {
    super(message);
    this.name = 'PublicError';
    this.status = status;
    this.code = code;
  }
}

export const notConfigured = (what: string) => new PublicError(503, 'not_configured', `${what} isn’t set up on this server.`);
