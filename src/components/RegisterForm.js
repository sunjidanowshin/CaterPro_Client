"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { toast } from "sonner";
import GoogleAuthButton from "@/components/GoogleAuthButton";
import { clearAuthTokenCache } from "@/lib/api";
import { authClient } from "@/lib/auth-client";
import {
  getDashboardPath,
  validateEmail,
  validateName,
  validatePassword,
  validatePhotoUrl,
} from "@/lib/validation";

export default function RegisterForm() {
  const router = useRouter();
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [photoUrl, setPhotoUrl] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  async function handleSubmit(event) {
    event.preventDefault();
    setError("");

    const validationError =
      validateName(name) ||
      validateEmail(email) ||
      validatePhotoUrl(photoUrl) ||
      validatePassword(password);

    if (validationError) {
      setError(validationError);
      toast.error(validationError);
      return;
    }

    setLoading(true);

    try {
      const { data, error: signUpError } = await authClient.signUp.email({
        name: name.trim(),
        email: email.trim(),
        password,
        image: photoUrl.trim() || undefined,
      });

      if (signUpError) {
        const message =
          signUpError.message || "Could not create your account. Please try again.";
        setError(message);
        toast.error(message);
        return;
      }

      clearAuthTokenCache();
      toast.success("Account created. Welcome to CaterPro!");
      router.push(getDashboardPath(data?.user?.role || "customer"));
      router.refresh();
    } catch {
      const message = "Unable to register right now. Please try again.";
      setError(message);
      toast.error(message);
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="flex flex-col gap-5">
      {error ? (
        <div
          role="alert"
          className="rounded-lg border border-error/30 bg-error/10 px-3 py-2 text-sm text-error"
        >
          {error}
        </div>
      ) : null}

      <form onSubmit={handleSubmit} className="flex flex-col gap-4" noValidate>
        <div>
          <label
            htmlFor="register-name"
            className="mb-1 block text-sm font-medium text-base-content/80"
          >
            Full name
          </label>
          <input
            id="register-name"
            name="name"
            type="text"
            autoComplete="name"
            value={name}
            onChange={(event) => setName(event.target.value)}
            placeholder="Jane Doe"
            className="input input-primary w-full"
            required
          />
        </div>

        <div>
          <label
            htmlFor="register-email"
            className="mb-1 block text-sm font-medium text-base-content/80"
          >
            Email
          </label>
          <input
            id="register-email"
            name="email"
            type="email"
            autoComplete="email"
            value={email}
            onChange={(event) => setEmail(event.target.value)}
            placeholder="you@example.com"
            className="input input-primary w-full"
            required
          />
        </div>

        <div>
          <label
            htmlFor="register-photo"
            className="mb-1 block text-sm font-medium text-base-content/80"
          >
            Photo URL <span className="font-normal text-base-content/50">(optional)</span>
          </label>
          <input
            id="register-photo"
            name="photoUrl"
            type="url"
            autoComplete="photo"
            value={photoUrl}
            onChange={(event) => setPhotoUrl(event.target.value)}
            placeholder="https://example.com/photo.jpg"
            className="input input-primary w-full"
          />
        </div>

        <div>
          <label
            htmlFor="register-password"
            className="mb-1 block text-sm font-medium text-base-content/80"
          >
            Password
          </label>
          <div className="join w-full">
            <input
              id="register-password"
              name="password"
              type={showPassword ? "text" : "password"}
              autoComplete="new-password"
              value={password}
              onChange={(event) => setPassword(event.target.value)}
              placeholder="Create a password"
              className="input input-primary join-item w-full"
              required
            />
            <button
              type="button"
              onClick={() => setShowPassword((visible) => !visible)}
              className="btn btn-outline join-item px-3 text-xs font-medium"
              aria-label={showPassword ? "Hide password" : "Show password"}
            >
              {showPassword ? "Hide" : "Show"}
            </button>
          </div>
          <p className="mt-1.5 text-xs leading-relaxed text-base-content/60">
            Use at least 6 characters with one uppercase and one lowercase letter.
          </p>
        </div>

        <button
          type="submit"
          disabled={loading}
          className="btn btn-primary mt-1 w-full font-medium"
        >
          {loading ? (
            <>
              <span className="loading loading-spinner loading-sm" />
              Creating account...
            </>
          ) : (
            "Create account"
          )}
        </button>
      </form>

      <div className="flex items-center gap-3 text-xs uppercase tracking-wide text-base-content/50">
        <span className="h-px flex-1 bg-base-300" />
        or
        <span className="h-px flex-1 bg-base-300" />
      </div>

      <GoogleAuthButton />

      <p className="text-center text-sm text-base-content/70">
        Already have an account?{" "}
        <Link href="/login" className="font-medium text-primary hover:underline">
          Login
        </Link>
      </p>
    </div>
  );
}
