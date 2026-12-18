import ContactForm from "@/components/contact/ContactForm";
import Icon from "@/components/ui/Icon";

export const metadata = {
  title: "Contact",
  description: "Get in touch with the CaterPro team.",
};

const CONTACT_CARDS = [
  {
    icon: "mail",
    title: "Email us",
    lines: ["hello@caterpro.example", "Replies within one business day"],
  },
  {
    icon: "phone",
    title: "Call us",
    lines: ["+1 (555) 010-2040", "Mon-Fri, 9:00 to 17:00"],
  },
  {
    icon: "mapPin",
    title: "Visit us",
    lines: ["CaterPro HQ", "Serving hosts and partners locally"],
  },
  {
    icon: "clock",
    title: "Support hours",
    lines: ["Monday to Friday", "9:00 to 17:00 local time"],
  },
];

export default function ContactPage() {
  return (
    <main className="flex-1 bg-base-200">
      <section className="border-b border-base-300 bg-gradient-to-br from-base-100 via-base-100 to-base-200">
        <div className="mx-auto w-full max-w-6xl px-4 py-14 sm:px-6 lg:py-16">
          <div className="max-w-2xl">
            <span className="badge badge-secondary border-none px-3 py-3 text-xs font-semibold uppercase tracking-[0.18em]">
              Contact
            </span>
            <h1 className="mt-5 font-serif text-4xl font-semibold tracking-tight text-primary sm:text-5xl">
              Let&apos;s talk about your next event
            </h1>
            <p className="mt-4 text-base leading-relaxed text-base-content/70">
              Questions about a package, a booking, or partnering with CaterPro? Send a
              note and our team will point you in the right direction.
            </p>
          </div>
        </div>
      </section>

      <section className="mx-auto w-full max-w-6xl px-4 py-12 sm:px-6">
        <div className="grid gap-8 lg:grid-cols-[0.85fr_1.15fr]">
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-1">
            {CONTACT_CARDS.map((card) => (
              <article
                key={card.title}
                className="rounded-box border border-base-300 bg-base-100 p-5 shadow-sm"
              >
                <div className="flex items-start gap-4">
                  <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-secondary/20 text-primary">
                    <Icon name={card.icon} className="h-5 w-5" />
                  </span>
                  <div>
                    <h2 className="font-semibold text-base-content">{card.title}</h2>
                    {card.lines.map((line) => (
                      <p key={line} className="mt-1 text-sm text-base-content/65">
                        {line}
                      </p>
                    ))}
                  </div>
                </div>
              </article>
            ))}
          </div>

          <div>
            <h2 className="font-serif text-2xl font-semibold text-primary">Send a message</h2>
            <p className="mt-1 text-sm text-base-content/60">
              Fill in the form and we will be in touch.
            </p>
            <div className="mt-5">
              <ContactForm />
            </div>
          </div>
        </div>
      </section>
    </main>
  );
}
