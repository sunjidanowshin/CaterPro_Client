"use client";

import { useState } from "react";
import { toast } from "sonner";
import { authClient } from "@/lib/auth-client";

export default function GoogleAuthButton() {
  const [loading, setLoading] = useState(false);

  async function handleGoogleSignIn() {
    if (loading) {
      return;
    }

    setLoading(true);

    try {
      const { error } = await authClient.signIn.social({
        provider: "google",
        callbackURL: "/dashboard",
        errorCallbackURL: "/login",
      });

      if (error) {
        toast.error(error.message || "Google sign-in is not available right now.");
        setLoading(false);
      }
    } catch {
      toast.error("Could not start Google sign-in. Please try again.");
      setLoading(false);
    }
  }

  return (
    <button
      type="button"
      onClick={handleGoogleSignIn}
      disabled={loading}
      className="btn btn-outline btn-primary w-full font-medium"
    >
      {loading ? (
        <span className="loading loading-spinner loading-sm" />
      ) : (
        <svg
          xmlns="http://www.w3.org/2000/svg"
          viewBox="0 0 24 24"
          className="h-5 w-5"
          aria-hidden="true"
        >
          <path
            fill="#4285F4"
            d="M23.49 12.27c0-.79-.07-1.54-.19-2.27H12v4.51h6.47a5.54 5.54 0 0 1-2.4 3.63v3.02h3.88c2.27-2.09 3.54-5.17 3.54-8.89Z"
          />
          <path
            fill="#34A853"
            d="M12 24c3.24 0 5.95-1.08 7.93-2.91l-3.88-3.02c-1.08.72-2.45 1.15-4.05 1.15-3.12 0-5.76-2.1-6.71-4.93H1.29v3.12A12 12 0 0 0 12 24Z"
          />
          <path
            fill="#FBBC05"
            d="M5.29 14.29A7.2 7.2 0 0 1 4.91 12c0-.79.14-1.56.38-2.29V6.59H1.29A12 12 0 0 0 0 12c0 1.94.46 3.77 1.29 5.41l4-3.12Z"
          />
          <path
            fill="#EA4335"
            d="M12 4.78c1.76 0 3.34.6 4.58 1.8l3.44-3.44C17.95 1.19 15.24 0 12 0A12 12 0 0 0 1.29 6.59l4 3.12C6.24 6.88 8.88 4.78 12 4.78Z"
          />
        </svg>
      )}
      {loading ? "Connecting to Google..." : "Continue with Google"}
    </button>
  );
}
