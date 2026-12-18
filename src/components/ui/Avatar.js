import { getInitials } from "@/lib/format";

export default function Avatar({ user, size = "md", className = "" }) {
  const sizes = {
    xs: "w-7",
    sm: "w-9",
    md: "w-11",
    lg: "w-16",
    xl: "w-24",
  };

  return (
    <div className={`avatar ${className}`}>
      <div className={`${sizes[size] || sizes.md} rounded-full`}>
        {user?.image ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img src={user.image} alt={user.name || "Account avatar"} />
        ) : (
          <span className="flex h-full w-full items-center justify-center bg-primary text-sm font-semibold text-primary-content">
            {getInitials(user?.name || user?.businessName)}
          </span>
        )}
      </div>
    </div>
  );
}
