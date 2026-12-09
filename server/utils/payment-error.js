export default class PaymentError extends Error {
  constructor(code, message, { statusCode = 500, retryable = false } = {}) {
    super(message);
    this.name = "PaymentError";
    this.code = code;
    this.statusCode = statusCode;
    this.retryable = retryable;
  }
}
