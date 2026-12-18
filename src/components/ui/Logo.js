import Link from "next/link";

const SIZES = {
  sm: { mark: "h-8 w-8", text: "text-lg" },
  md: { mark: "h-10 w-10", text: "text-xl sm:text-2xl" },
  lg: { mark: "h-12 w-12", text: "text-2xl sm:text-3xl" },
};

export function LogoMark({ className = "h-10 w-10" }) {
  return (
    <svg
      viewBox="0 0 40 40"
      className={className}
      role="img"
      aria-label="CaterPro logo"
      xmlns="http://www.w3.org/2000/svg"
    >
      <rect width="40" height="40" rx="12" fill="#6b4226" />
      <path
        d="M9.5 25.5c.6-5.6 4.7-9.6 10.5-9.6s9.9 4 10.5 9.6"
        fill="#d4a017"
      />
      <path
        d="M18.6 15.2c0-1.4 1.1-2.4 2.4-2.4s2.4 1 2.4 2.4"
        fill="none"
        stroke="#f9e3a7"
        strokeWidth="2"
        strokeLinecap="round"
      />
      <rect x="7.5" y="25.5" width="25" height="3" rx="1.5" fill="#f9e3a7" />
      <path
        d="M20 10.6v2.2M14.2 11.4l.9 1.9M25.8 11.4l-.9 1.9"
        fill="none"
        stroke="#fff8ec"
        strokeWidth="1.4"
        strokeLinecap="round"
      />
    </svg>
  );
}

export default function Logo({
  href = "/",
  size = "md",
  tone = "default",
  showText = true,
  className = "",
  onClick,
}) {
  const selected = SIZES[size] || SIZES.md;
  const textColor = tone === "light" ? "text-neutral-content" : "text-primary";
  const content = (
    <>
      <LogoMark className={`${selected.mark} shrink-0 drop-shadow-sm`} />
      {showText ? (
        <span
          className={`font-serif ${selected.text} font-semibold tracking-tight ${textColor}`}
        >
          CaterPro
        </span>
      ) : null}
    </>
  );

  if (!href) {
    return (
      <span className={`inline-flex items-center gap-2.5 ${className}`}>{content}</span>
    );
  }

  return (
    <Link
      href={href}
      onClick={onClick}
      className={`inline-flex items-center gap-2.5 ${className}`}
      aria-label="CaterPro home"
    >
      {content}
    </Link>
  );
}
