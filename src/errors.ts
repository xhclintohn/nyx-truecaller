export class TruecallerError extends Error {
  status?: number;
  retryAfter?: number;
  body?: string;
  constructor(message: string, options: { status?: number; retryAfter?: number; body?: string } = {}) {
    super(message);
    this.name = "TruecallerError";
    this.status = options.status;
    this.retryAfter = options.retryAfter;
    this.body = options.body;
  }
}
