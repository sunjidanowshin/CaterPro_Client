import "server-only";

import { betterAuth } from "better-auth";
import { createAuthMiddleware, APIError } from "better-auth/api";
import { nextCookies } from "better-auth/next-js";
import { jwt } from "better-auth/plugins";
import { mongodbAdapter } from "@better-auth/mongo-adapter";
import { MongoClient } from "mongodb";
import { validatePassword, validatePhotoUrl } from "@/lib/validation";

const globalForAuth = globalThis;

function readAuthEnv() {
  const mongoUri = process.env.MONGODB_URI;
  const secret = process.env.BETTER_AUTH_SECRET;

  if (!mongoUri) {
    throw new Error("MONGODB_URI is missing. Add it to .env.local.");
  }

  if (!secret) {
    throw new Error("BETTER_AUTH_SECRET is missing. Add it to .env.local.");
  }

  return {
    mongoUri,
    secret,
    baseURL: process.env.BETTER_AUTH_URL || process.env.NEXT_PUBLIC_APP_URL,
    googleClientId: process.env.GOOGLE_CLIENT_ID,
    googleClientSecret: process.env.GOOGLE_CLIENT_SECRET,
  };
}

function createAuth() {
  const { mongoUri, secret, baseURL, googleClientId, googleClientSecret } =
    readAuthEnv();

  const mongoClient =
    globalForAuth.__caterproMongoClient || new MongoClient(mongoUri);
  globalForAuth.__caterproMongoClient = mongoClient;

  const socialProviders = {};

  if (googleClientId && googleClientSecret) {
    socialProviders.google = {
      clientId: googleClientId,
      clientSecret: googleClientSecret,
      prompt: "select_account",
    };
  }

  return betterAuth({
    appName: "CaterPro",
    baseURL,
    secret,
    database: mongodbAdapter(mongoClient.db()),
    session: {
      expiresIn: 60 * 60 * 24 * 7,
      updateAge: 60 * 60 * 24,
    },
    emailAndPassword: {
      enabled: true,
      minPasswordLength: 6,
      maxPasswordLength: 128,
      autoSignIn: true,
    },
    socialProviders,
    user: {
      additionalFields: {
        role: {
          type: "string",
          required: false,
          defaultValue: "customer",
          input: false,
          returned: true,
        },
      },
    },
    hooks: {
      before: createAuthMiddleware(async (ctx) => {
        if (ctx.path !== "/sign-up/email") {
          return;
        }

        const body = ctx.body || {};

        if (typeof body.name !== "string" || body.name.trim().length < 2) {
          throw new APIError("BAD_REQUEST", {
            message: "Please enter your full name.",
          });
        }

        const passwordError = validatePassword(body.password);
        if (passwordError) {
          throw new APIError("BAD_REQUEST", { message: passwordError });
        }

        const photoUrlError = validatePhotoUrl(body.image || "");
        if (photoUrlError) {
          throw new APIError("BAD_REQUEST", { message: photoUrlError });
        }
      }),
    },
    plugins: [
      jwt({
        jwt: {
          expirationTime: "1h",
          definePayload: ({ user }) => ({
            id: user.id,
            name: user.name,
            email: user.email,
            role: user.role || "customer",
          }),
        },
      }),
      nextCookies(),
    ],
  });
}

export function getAuth() {
  if (!globalForAuth.__caterproAuth) {
    globalForAuth.__caterproAuth = createAuth();
  }

  return globalForAuth.__caterproAuth;
}
