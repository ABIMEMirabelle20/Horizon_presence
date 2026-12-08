export class ServiceError extends Error {
  constructor(message, fieldErrors = {}) {
    super(message);
    this.name = 'ServiceError';
    this.fieldErrors = fieldErrors;
  }
}
