// An error with an HTTP status. Services throw it, the error handler in app.js sends it.
export class ServiceError extends Error {
    constructor(status, message, extra = {}) {
        super(message);
        this.status = status;
        this.extra = extra;
    }
}
