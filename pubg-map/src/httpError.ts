export class HttpError extends Error {
  statusCode: number;
  
  constructor(
    statusCode: number,
    message: string
  ) {
    super(message);
    this.name = 'HttpError';
    this.statusCode = statusCode;
  }
}


export class NotFoundError extends HttpError {
  constructor(message: string) {
    super(404, message);
    this.name = 'NotFoundError';
  }
}

export class ConflictError extends HttpError {
  constructor(message: string) {
    super(409, message);
    this.name = 'ConflictError';
  }
}