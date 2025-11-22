import { NextResponse } from "next/server";

export class ApiError extends Error {
  status: number;
  constructor(status: number, message: string) {
    super(message);
    this.status = status;
  }
}

export class UnauthorizedError extends ApiError {
  constructor(message = "Unauthorized") {
    super(401, message);
  }
}

export class PaymentRequiredError extends ApiError {
  constructor(message = "Pagamento necessario") {
    super(402, message);
  }
}

export class ValidationError extends ApiError {
  constructor(message = "Dados invalidos") {
    super(400, message);
  }
}

export function handleApiError(err: unknown) {
  if (err instanceof ApiError) {
    return NextResponse.json({ error: err.message }, { status: err.status });
  }
  console.error("Internal API error", err);
  return NextResponse.json({ error: "Algo deu errado. Tente novamente mais tarde." }, { status: 500 });
}
