import { toNextJsHandler } from "better-auth/next-js";
import { getAuth } from "@/lib/auth";

const handlers = toNextJsHandler((request) => getAuth().handler(request));

async function handleAuthRequest(request) {
  if (!process.env.MONGODB_URI || !process.env.BETTER_AUTH_SECRET) {
    return Response.json(
      {
        message:
          "Authentication is not configured. Add the required environment variables to .env.local.",
      },
      { status: 503 },
    );
  }

  const handler = handlers[request.method.toUpperCase()];

  if (!handler) {
    return new Response("Method Not Allowed", { status: 405 });
  }

  try {
    return await handler(request);
  } catch (error) {
    console.error("Authentication request failed:", error);
    return Response.json(
      {
        message:
          "Authentication is temporarily unavailable. Please try again.",
      },
      { status: 503 },
    );
  }
}

export const GET = handleAuthRequest;
export const POST = handleAuthRequest;
export const PATCH = handleAuthRequest;
export const PUT = handleAuthRequest;
export const DELETE = handleAuthRequest;
