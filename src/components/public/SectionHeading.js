export default function SectionHeading({
  eyebrow,
  title,
  description,
  align = "center",
  dark = false,
}) {
  const alignment =
    align === "left" ? "items-start text-left" : "items-center text-center";

  return (
    <div className={`flex flex-col ${alignment}`}>
      {eyebrow ? (
        <span
          className={`badge badge-secondary border-none px-3 text-[0.7rem] font-semibold uppercase tracking-[0.18em] ${
            dark ? "text-secondary-content" : ""
          }`}
        >
          {eyebrow}
        </span>
      ) : null}
      <h2
        className={`mt-4 font-serif text-3xl font-semibold tracking-tight sm:text-4xl ${
          dark ? "text-neutral-content" : "text-primary"
        }`}
      >
        {title}
      </h2>
      {description ? (
        <p
          className={`mt-3 max-w-2xl text-base leading-relaxed ${
            dark ? "text-neutral-content/70" : "text-base-content/65"
          }`}
        >
          {description}
        </p>
      ) : null}
    </div>
  );
}
