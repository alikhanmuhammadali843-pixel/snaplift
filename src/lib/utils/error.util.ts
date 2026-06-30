import { NextResponse } from "next/server";

export function errorResponse(
  message: string,
  errors: string[],
  status: number
) {
  return NextResponse.json(
    {
      success: false,
      message,
      errors,
    },
    { status }
  );
}

export function sanitizeError(error: unknown): string {
  if (error instanceof Error) {
    if (
      error.message.includes("storage") ||
      error.message.includes("upload") ||
      error.message.includes("database") ||
      error.message.includes("fetch") ||
      error.message.includes("network")
    ) {
      return error.message;
    }
  }
  return "An unexpected error occurred. Please try again.";
}
