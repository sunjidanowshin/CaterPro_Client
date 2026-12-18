"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { motion } from "framer-motion";
import { toast } from "sonner";
import Avatar from "@/components/ui/Avatar";
import Icon from "@/components/ui/Icon";
import PageHeader from "@/components/ui/PageHeader";
import { Skeleton } from "@/components/ui/Skeleton";
import { apiFetch } from "@/lib/api";
import { validatePhotoUrl } from "@/lib/validation";

function extractProfile(response) {
  return response?.user || response?.profile || response?.data?.user || response?.data || response || {};
}

function isValidPhone(value) {
  if (!value) {
    return true;
  }

  return /^[+\d][\d\s()-]{6,19}$/.test(value);
}

export default function ProfileForm({ role, user }) {
  const router = useRouter();
  const isManager = role === "manager";
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState("");
  const [saving, setSaving] = useState(false);
  const [email, setEmail] = useState(user?.email || "");
  const [form, setForm] = useState({
    name: user?.name || "",
    image: user?.image || "",
    phone: "",
    businessName: "",
    businessDescription: "",
    address: "",
    businessImage: "",
  });
  const [errors, setErrors] = useState({});
  const [reloadToken, setReloadToken] = useState(0);
  const userEmail = user?.email || "";
  const userImage = user?.image || "";
  const userName = user?.name || "";

  useEffect(() => {
    const controller = new AbortController();

    async function loadProfile() {
      try {
        const response = await apiFetch("/me", { signal: controller.signal });

        if (controller.signal.aborted) {
          return;
        }

        const profile = extractProfile(response);

        setEmail(profile.email || userEmail);
        setForm({
          name: profile.name || userName,
          image: profile.image || userImage,
          phone: profile.phone || "",
          businessName: profile.businessName || "",
          businessDescription: profile.businessDescription || "",
          address: profile.address || "",
          businessImage: profile.businessImage || "",
        });
      } catch (fetchError) {
        if (fetchError?.name === "AbortError" || controller.signal.aborted) {
          return;
        }

        setLoadError(fetchError.message || "Could not load your profile.");
      } finally {
        if (!controller.signal.aborted) {
          setLoading(false);
        }
      }
    }

    loadProfile();
    return () => controller.abort();
  }, [reloadToken, userEmail, userImage, userName]);

  function updateField(field, value) {
    setForm((current) => ({ ...current, [field]: value }));
    setErrors((current) => ({ ...current, [field]: "" }));
  }

  function validate() {
    const nextErrors = {};

    if (form.name.trim().length < 2) {
      nextErrors.name = "Please enter your full name.";
    }

    const imageError = validatePhotoUrl(form.image);
    if (imageError) {
      nextErrors.image = imageError;
    }

    if (!isValidPhone(form.phone.trim())) {
      nextErrors.phone = "Enter a valid phone number.";
    }

    if (isManager) {
      if (form.businessName.trim().length < 2) {
        nextErrors.businessName = "Please enter your business name.";
      }

      const businessImageError = validatePhotoUrl(form.businessImage);
      if (businessImageError) {
        nextErrors.businessImage = businessImageError;
      }
    }

    return nextErrors;
  }

  async function handleSubmit(event) {
    event.preventDefault();
    const nextErrors = validate();

    if (Object.keys(nextErrors).length > 0) {
      setErrors(nextErrors);
      toast.error("Please fix the highlighted fields.");
      return;
    }

    const payload = {
      name: form.name.trim(),
      image: form.image.trim(),
      phone: form.phone.trim(),
    };

    if (isManager) {
      payload.businessName = form.businessName.trim();
      payload.businessDescription = form.businessDescription.trim();
      payload.address = form.address.trim();
      payload.businessImage = form.businessImage.trim();
    }

    setSaving(true);

    try {
      await apiFetch("/me", { method: "PATCH", body: payload });
      toast.success("Profile updated successfully.");
      router.refresh();
    } catch (saveError) {
      toast.error(saveError.message || "Could not update your profile.");
    } finally {
      setSaving(false);
    }
  }

  if (loading) {
    return (
      <div className="space-y-6">
        <Skeleton className="h-10 w-64" />
        <div className="grid gap-6 lg:grid-cols-[0.85fr_1.15fr]">
          <Skeleton className="h-64 w-full rounded-box" />
          <Skeleton className="h-96 w-full rounded-box" />
        </div>
      </div>
    );
  }

  if (loadError) {
    return (
      <div className="rounded-box border border-error/30 bg-error/10 p-5">
        <p className="font-medium text-error">{loadError}</p>
        <button
          type="button"
          onClick={() => {
            setLoading(true);
            setLoadError("");
            setReloadToken((value) => value + 1);
          }}
          className="btn btn-primary btn-sm mt-3"
        >
          Try again
        </button>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow={isManager ? "Manager dashboard" : "Customer dashboard"}
        title={isManager ? "Business profile" : "My profile"}
        description={
          isManager
            ? "Update your contact details and the business information shown to customers."
            : "Keep your personal details and contact information up to date."
        }
      />

      <div className="grid gap-6 lg:grid-cols-[0.8fr_1.2fr]">
        <motion.aside
          initial={{ opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          className="h-fit rounded-box border border-base-300 bg-base-100 p-6 text-center shadow-sm"
        >
          <Avatar user={{ ...user, name: form.name, image: form.image }} size="xl" className="mx-auto" />
          <h2 className="mt-4 font-serif text-xl font-semibold text-base-content">
            {form.name || "Your name"}
          </h2>
          <p className="mt-1 break-all text-sm text-base-content/55">{email || "No email"}</p>
          <span className="badge badge-secondary mt-3 border-none px-3 text-xs font-semibold uppercase tracking-wide">
            {isManager ? "Catering Manager" : "Customer"}
          </span>
          {isManager && form.businessName ? (
            <div className="mt-5 rounded-box bg-base-200/70 p-3 text-left">
              <p className="text-xs font-semibold uppercase tracking-wide text-base-content/50">Business</p>
              <p className="mt-1 text-sm font-medium text-base-content">{form.businessName}</p>
              {form.address ? (
                <p className="mt-1 flex items-start gap-1.5 text-xs text-base-content/60">
                  <Icon name="mapPin" className="mt-0.5 h-3.5 w-3.5 shrink-0 text-secondary" />
                  {form.address}
                </p>
              ) : null}
            </div>
          ) : null}
        </motion.aside>

        <motion.form
          initial={{ opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.05 }}
          onSubmit={handleSubmit}
          className="rounded-box border border-base-300 bg-base-100 p-6 shadow-sm sm:p-7"
          noValidate
        >
          <h2 className="font-serif text-xl font-semibold text-base-content">Personal details</h2>
          <div className="mt-5 grid gap-4 sm:grid-cols-2">
            <div>
              <label htmlFor="profile-name" className="mb-1 block text-sm font-medium text-base-content/80">
                Full name
              </label>
              <input
                id="profile-name"
                type="text"
                value={form.name}
                onChange={(event) => updateField("name", event.target.value)}
                className={`input input-primary w-full ${errors.name ? "input-error" : ""}`}
              />
              {errors.name ? <p className="mt-1 text-xs text-error">{errors.name}</p> : null}
            </div>
            <div>
              <label htmlFor="profile-email" className="mb-1 block text-sm font-medium text-base-content/80">
                Email
              </label>
              <input
                id="profile-email"
                type="email"
                value={email}
                readOnly
                className="input w-full cursor-not-allowed bg-base-200"
              />
            </div>
            <div>
              <label htmlFor="profile-phone" className="mb-1 block text-sm font-medium text-base-content/80">
                Phone
              </label>
              <input
                id="profile-phone"
                type="tel"
                value={form.phone}
                onChange={(event) => updateField("phone", event.target.value)}
                placeholder="+1 (555) 010-2040"
                className={`input input-primary w-full ${errors.phone ? "input-error" : ""}`}
              />
              {errors.phone ? <p className="mt-1 text-xs text-error">{errors.phone}</p> : null}
            </div>
            <div>
              <label htmlFor="profile-image" className="mb-1 block text-sm font-medium text-base-content/80">
                Photo URL
              </label>
              <input
                id="profile-image"
                type="url"
                value={form.image}
                onChange={(event) => updateField("image", event.target.value)}
                placeholder="https://example.com/photo.jpg"
                className={`input input-primary w-full ${errors.image ? "input-error" : ""}`}
              />
              {errors.image ? <p className="mt-1 text-xs text-error">{errors.image}</p> : null}
            </div>
          </div>

          {isManager ? (
            <>
              <h2 className="mt-8 border-t border-base-300 pt-6 font-serif text-xl font-semibold text-base-content">
                Business information
              </h2>
              <div className="mt-5 grid gap-4 sm:grid-cols-2">
                <div>
                  <label htmlFor="profile-business-name" className="mb-1 block text-sm font-medium text-base-content/80">
                    Business name
                  </label>
                  <input
                    id="profile-business-name"
                    type="text"
                    value={form.businessName}
                    onChange={(event) => updateField("businessName", event.target.value)}
                    className={`input input-primary w-full ${errors.businessName ? "input-error" : ""}`}
                  />
                  {errors.businessName ? <p className="mt-1 text-xs text-error">{errors.businessName}</p> : null}
                </div>
                <div>
                  <label htmlFor="profile-business-image" className="mb-1 block text-sm font-medium text-base-content/80">
                    Business image URL
                  </label>
                  <input
                    id="profile-business-image"
                    type="url"
                    value={form.businessImage}
                    onChange={(event) => updateField("businessImage", event.target.value)}
                    placeholder="https://example.com/kitchen.jpg"
                    className={`input input-primary w-full ${errors.businessImage ? "input-error" : ""}`}
                  />
                  {errors.businessImage ? <p className="mt-1 text-xs text-error">{errors.businessImage}</p> : null}
                </div>
                <div className="sm:col-span-2">
                  <label htmlFor="profile-address" className="mb-1 block text-sm font-medium text-base-content/80">
                    Address
                  </label>
                  <input
                    id="profile-address"
                    type="text"
                    value={form.address}
                    onChange={(event) => updateField("address", event.target.value)}
                    placeholder="Kitchen or service area address"
                    className="input input-primary w-full"
                  />
                </div>
                <div className="sm:col-span-2">
                  <label htmlFor="profile-business-description" className="mb-1 block text-sm font-medium text-base-content/80">
                    Business description
                  </label>
                  <textarea
                    id="profile-business-description"
                    rows={4}
                    value={form.businessDescription}
                    onChange={(event) => updateField("businessDescription", event.target.value)}
                    placeholder="Tell hosts about your kitchen, style, and specialties..."
                    className="textarea textarea-primary w-full"
                  />
                </div>
              </div>
            </>
          ) : null}

          <div className="mt-7 flex justify-end border-t border-base-300 pt-5">
            <button type="submit" disabled={saving} className="btn btn-primary font-medium">
              {saving ? <span className="loading loading-spinner loading-sm" /> : null}
              {saving ? "Saving..." : "Save changes"}
            </button>
          </div>
        </motion.form>
      </div>
    </div>
  );
}
