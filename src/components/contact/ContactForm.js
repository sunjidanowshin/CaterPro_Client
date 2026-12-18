"use client";

import { useState } from "react";
import { motion } from "framer-motion";
import { toast } from "sonner";
import Icon from "@/components/ui/Icon";
import { apiFetch } from "@/lib/api";

const INITIAL_FORM = {
  name: "",
  email: "",
  message: "",
};

export default function ContactForm() {
  const [form, setForm] = useState(INITIAL_FORM);
  const [errors, setErrors] = useState({});
  const [submitError, setSubmitError] = useState("");
  const [sending, setSending] = useState(false);

  function updateField(field, value) {
    setForm((current) => ({ ...current, [field]: value }));
    setErrors((current) => ({ ...current, [field]: "" }));
    if (submitError) {
      setSubmitError("");
    }
  }

  function validate() {
    const nextErrors = {};

    if (form.name.trim().length < 2) {
      nextErrors.name = "Please enter your name.";
    }

    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(form.email.trim())) {
      nextErrors.email = "Please enter a valid email address.";
    }

    if (form.message.trim().length < 10) {
      nextErrors.message = "Please write at least 10 characters.";
    }

    return nextErrors;
  }

  async function handleSubmit(event) {
    event.preventDefault();
    setSubmitError("");
    const nextErrors = validate();

    if (Object.keys(nextErrors).length > 0) {
      setErrors(nextErrors);
      toast.error("Please fix the highlighted fields.");
      return;
    }

    setSending(true);

    try {
      await apiFetch("/contact", {
        method: "POST",
        body: {
          name: form.name.trim(),
          email: form.email.trim(),
          message: form.message.trim(),
        },
        auth: false,
      });
      setForm(INITIAL_FORM);
      setErrors({});
      toast.success("Thanks for reaching out! We will get back to you soon.");
    } catch (error) {
      const message = error.message || "Could not send your message. Please try again.";
      setSubmitError(message);
      toast.error(message);
    } finally {
      setSending(false);
    }
  }

  return (
    <motion.form
      initial={{ opacity: 0, y: 16 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, amount: 0.15 }}
      transition={{ duration: 0.4 }}
      onSubmit={handleSubmit}
      className="rounded-box border border-base-300 bg-base-100 p-6 shadow-sm sm:p-8"
      noValidate
    >
      {submitError ? (
        <div
          role="alert"
          className="mb-5 rounded-lg border border-error/30 bg-error/10 px-3 py-2 text-sm text-error"
        >
          {submitError}
        </div>
      ) : null}

      <div className="grid gap-4 sm:grid-cols-2">
        <div>
          <label htmlFor="contact-name" className="mb-1 block text-sm font-medium text-base-content/80">
            Name
          </label>
          <input
            id="contact-name"
            type="text"
            value={form.name}
            onChange={(event) => updateField("name", event.target.value)}
            placeholder="Your full name"
            disabled={sending}
            className={`input input-primary w-full ${errors.name ? "input-error" : ""}`}
          />
          {errors.name ? <p className="mt-1 text-xs text-error">{errors.name}</p> : null}
        </div>
        <div>
          <label htmlFor="contact-email" className="mb-1 block text-sm font-medium text-base-content/80">
            Email
          </label>
          <input
            id="contact-email"
            type="email"
            value={form.email}
            onChange={(event) => updateField("email", event.target.value)}
            placeholder="you@example.com"
            disabled={sending}
            className={`input input-primary w-full ${errors.email ? "input-error" : ""}`}
          />
          {errors.email ? <p className="mt-1 text-xs text-error">{errors.email}</p> : null}
        </div>
        <div className="sm:col-span-2">
          <label htmlFor="contact-message" className="mb-1 block text-sm font-medium text-base-content/80">
            Message
          </label>
          <textarea
            id="contact-message"
            rows={6}
            value={form.message}
            onChange={(event) => updateField("message", event.target.value)}
            placeholder="Tell us a little about your question or event..."
            disabled={sending}
            className={`textarea textarea-primary w-full ${errors.message ? "textarea-error" : ""}`}
            maxLength={2000}
          />
          {errors.message ? <p className="mt-1 text-xs text-error">{errors.message}</p> : null}
        </div>
      </div>

      <button type="submit" disabled={sending} className="btn btn-primary mt-6 font-medium">
        {sending ? (
          <span className="loading loading-spinner loading-sm" />
        ) : (
          <Icon name="send" className="h-4 w-4" />
        )}
        {sending ? "Sending..." : "Send message"}
      </button>
    </motion.form>
  );
}
