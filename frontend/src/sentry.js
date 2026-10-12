import * as Sentry from "@sentry/react";

const SENTRY_DSN = process.env.REACT_APP_SENTRY_DSN;
const isProduction = process.env.NODE_ENV === "production";

if (SENTRY_DSN) {
  Sentry.init({
    dsn: SENTRY_DSN,
    environment: process.env.NODE_ENV || "development",
    integrations: [
      Sentry.browserTracingIntegration(),
      Sentry.replayIntegration({
        maskAllText: false,
        blockAllMedia: true,
      }),
    ],
    // Performance monitoring
    tracesSampleRate: isProduction ? 0.2 : 1.0,
    // Session Replay
    replaysSessionSampleRate: isProduction ? 0.05 : 0.2,
    replaysOnErrorSampleRate: 1.0,
  });
} else if (process.env.NODE_ENV !== "production") {
  console.info(
    "[Sentry] REACT_APP_SENTRY_DSN not configured. Sentry tracking is disabled until DSN is provided."
  );
}

/**
 * Synchronize authenticated user identity with Sentry.
 */
export function setUserContext(user) {
  if (!SENTRY_DSN) return;
  if (user) {
    Sentry.setUser({
      id: user._id || user.id || user.email,
      email: user.email,
      username: user.name || user.fullName,
      role: user.role,
    });
  } else {
    Sentry.setUser(null);
  }
}

/**
 * Clear user context upon logout.
 */
export function clearUserContext() {
  if (!SENTRY_DSN) return;
  Sentry.setUser(null);
}

/**
 * Manually capture exception with optional context metadata.
 */
export function captureException(error, context) {
  if (SENTRY_DSN) {
    Sentry.captureException(error, context);
  } else {
    console.error("[Captured Exception (Sentry disabled)]:", error, context);
  }
}

/**
 * Manually capture informational or warning message.
 */
export function captureMessage(message, level = "info") {
  if (SENTRY_DSN) {
    Sentry.captureMessage(message, level);
  } else {
    console.log(`[Captured Message (Sentry disabled) - ${level}]:`, message);
  }
}

export { Sentry };
export default Sentry;
