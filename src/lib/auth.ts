import "server-only";
import { betterAuth } from "better-auth";
import { APIError, createAuthMiddleware, isAPIError } from "better-auth/api";
import { prismaAdapter } from "better-auth/adapters/prisma";
import { nextCookies } from "better-auth/next-js";
import { APP_NAME } from "@/lib/brand";
import { isLiveSite } from "@/lib/env-check";
import { sanitizeUserFields, TERMS_REQUIRED } from "@/lib/validation/auth";
import { db } from "@/lib/db";
import { reportError } from "@/server/alerts";
import { sendEmail } from "@/server/email";

export const googleEnabled = Boolean(
  process.env.GOOGLE_CLIENT_ID && process.env.GOOGLE_CLIENT_SECRET,
);

export const auth = betterAuth({
  appName: APP_NAME,
  baseURL: process.env.BETTER_AUTH_URL,
  secret: process.env.BETTER_AUTH_SECRET,
  database: prismaAdapter(db, { provider: "postgresql" }),

  emailAndPassword: {
    enabled: true,
    minPasswordLength: 8,
    maxPasswordLength: 128,
    autoSignIn: true,
    // A reset logs out every other device.
    revokeSessionsOnPasswordReset: true,
    resetPasswordTokenExpiresIn: 60 * 60,
    sendResetPassword: async ({ user, url }) => {
      await sendEmail({
        to: user.email,
        subject: `Reset your ${APP_NAME} password`,
        text: `Hi ${user.name},\n\nReset your password here (valid for 1 hour):\n${url}\n\nIf you didn't ask for this, ignore this email.`,
      });
    },
  },

  socialProviders: googleEnabled
    ? {
        google: {
          clientId: process.env.GOOGLE_CLIENT_ID!,
          clientSecret: process.env.GOOGLE_CLIENT_SECRET!,
          prompt: "select_account",
        },
      }
    : {},

  account: {
    // Google verifies email addresses, so signing in with Google using the same
    // email as an existing password account links the two.
    accountLinking: { enabled: true, trustedProviders: ["google"] },
  },

  // Changing your email (Settings → Email and password) sends a link to the
  // new address; it changes only once that's opened. Nothing else here sends
  // verification emails, so the generic "send one again" endpoint is off.
  emailVerification: {
    expiresIn: 60 * 60,
    sendVerificationEmail: async ({ user, url }) => {
      await sendEmail({
        to: user.email,
        subject: `Confirm your new ${APP_NAME} email address`,
        text: `Hi ${user.name},

To use this address for your ${APP_NAME} account, open this link (valid for 1 hour):
${url}

If you didn't ask for this, ignore this email: nothing changes.`,
      });
    },
  },

  user: {
    changeEmail: { enabled: true },
    additionalFields: {
      // Changed only through our own validated profile action.
      homeCurrency: { type: "string", required: false, defaultValue: "EUR", input: false },
      // Set by the server at sign-up (below), never from the request.
      termsAcceptedAt: { type: "date", required: false, input: false },
    },
  },

  session: {
    expiresIn: 60 * 60 * 24 * 30, // 30 days: travellers shouldn't get logged out mid-trip
    updateAge: 60 * 60 * 24,
    // No cookie cache: profile edits (name, avatar, currency) show up immediately,
    // and a revoked session stops working at once. Costs one indexed lookup.
  },

  // Log-in, sign-up and password-reset limits (on in production) are kept in
  // the database, so they hold across every server instance.
  rateLimit: { storage: "database" },

  // Profile changes go through our own validated action (src/server/actions/profile.ts),
  // so Better Auth's generic "update user" endpoint is switched off.
  disabledPaths: ["/update-user", "/send-verification-email"],

  // Better Auth answers its own errors, so they'd never reach src/instrumentation.ts.
  // Expected ones (a wrong password, a taken email) are API errors below 500.
  onAPIError: {
    onError: async (error) => {
      if (isAPIError(error) && error.statusCode < 500) return;
      console.error("[auth]", error);
      if (isLiveSite(process.env)) await reportError(error, { where: "/api/auth", doing: "logging in or signing up" });
    },
  },

  // Signing up with email needs the "I agree to the terms and privacy policy"
  // box ticked, checked here as well as in the form.
  hooks: {
    before: createAuthMiddleware(async (ctx) => {
      if (ctx.path === "/sign-up/email" && ctx.body?.acceptTerms !== true) {
        throw new APIError("BAD_REQUEST", { message: TERMS_REQUIRED, code: "TERMS_NOT_ACCEPTED" });
      }
    }),
  },

  // Sign-up and Google sign-in write users without going through our forms,
  // so clean the name and avatar here too (defence in depth). New accounts
  // record when the terms were agreed: the tick box for email sign-up, the
  // notice beside "Continue with Google" for Google.
  databaseHooks: {
    user: {
      create: { before: async (user) => ({ data: { ...sanitizeUserFields(user), termsAcceptedAt: new Date() } }) },
      update: { before: async (user) => ({ data: sanitizeUserFields(user) }) },
    },
  },

  // Must be last: lets server actions set auth cookies.
  plugins: [nextCookies()],
});

export type Session = typeof auth.$Infer.Session;
