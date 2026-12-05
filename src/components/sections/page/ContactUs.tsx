import type { SectionProps } from "../index";
import { str } from "@/lib/theme/settings";
import { getSiteSettings } from "@/lib/data/site-config";
import { ContactForm } from "./PageClient";

const Icon = ({ className = "w-6 h-6", children }: { className?: string; children: React.ReactNode }) => (
  <svg className={className} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
    {children}
  </svg>
);

const CARD = "flex items-start gap-5 p-6 rounded-3xl border transition-all hover:scale-[1.02] bg-white border-zinc-200";
const CARD_ICON = "w-14 h-14 shrink-0 rounded-2xl flex items-center justify-center bg-success/10 text-success";
const SOCIAL = "w-12 h-12 rounded-full flex items-center justify-center transition-all hover:scale-110 bg-zinc-100 text-zinc-600 hover:bg-zinc-200 hover:text-zinc-950";
const INPUT = "w-full px-4 py-3 rounded-xl border focus:outline-none focus:ring-2 focus:ring-success transition-all bg-zinc-50 border-zinc-200";

/** sections/contact-us.liquid */
export default async function ContactUs({ section }: SectionProps) {
  const s = section.settings;
  const id = section.id;
  const site = await getSiteSettings();
  const phoneCard = site.pages?.contactCards?.[0];
  const emailCard = site.pages?.contactCards?.[1];
  const visitCard = site.pages?.contactCards?.[2];
  const phoneVal = phoneCard?.value || site.phone || str(s, "phone");
  const emailVal = emailCard?.value || str(s, "email");
  const visitVal = visitCard?.value || str(s, "visit_detail");
  const socials: { key: string; label: string; icon: React.ReactNode }[] = [
    { key: "social_facebook", label: "Facebook", icon: <path d="M18 2h-3a5 5 0 0 0-5 5v3H7v4h3v8h4v-8h3l1-4h-4V7a1 1 0 0 1 1-1h3z" /> },
    { key: "social_twitter", label: "Twitter", icon: <path d="M22 4s-.7 2.1-2 3.4c1.6 10-9.4 17.3-18 11.6 2.2.1 4.4-.6 6-2C3 15.5.5 9.6 3 5c2.2 2.6 5.6 4.1 9 4-.9-4.2 4-6.6 7-3.8 1.1 0 3-1.2 3-1.2z" /> },
    {
      key: "social_instagram",
      label: "Instagram",
      icon: (
        <>
          <rect x="2" y="2" width="20" height="20" rx="5" ry="5" />
          <path d="M16 11.37A4 4 0 1 1 12.63 8 4 4 0 0 1 16 11.37z" />
          <line x1="17.5" y1="6.5" x2="17.51" y2="6.5" />
        </>
      ),
    },
    {
      key: "social_linkedin",
      label: "LinkedIn",
      icon: (
        <>
          <path d="M16 8a6 6 0 0 1 6 6v7h-4v-7a2 2 0 0 0-2-2 2 2 0 0 0-2 2v7h-4v-7a6 6 0 0 1 6-6z" />
          <rect x="2" y="9" width="4" height="12" />
          <circle cx="4" cy="4" r="2" />
        </>
      ),
    },
  ];
  return (
    <section className="bg-zinc-50 text-zinc-900">
      <div className="min-h-screen pt-32 pb-20 px-4 sm:px-6 lg:px-8 w-full max-w-7xl mx-auto">
        <div className="flex flex-col items-center text-center mb-16">
          <h1 className="text-4xl sm:text-5xl md:text-6xl font-black tracking-tighter mb-6">
            {str(s, "heading_top")} <span className="text-success">{str(s, "heading_accent")}</span>
          </h1>
          <p className="max-w-2xl text-lg sm:text-xl leading-relaxed text-zinc-600" dangerouslySetInnerHTML={{ __html: str(s, "subtitle") }} />
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-8 lg:gap-12">
          <div className="flex flex-col gap-6 sm:gap-8">
            <div className={CARD}>
              <div className={CARD_ICON}>
                <Icon>
                  <path d="M13.832 16.568a1 1 0 0 0 1.213-.303l.355-.465A2 2 0 0 1 17 15h3a2 2 0 0 1 2 2v3a2 2 0 0 1-2 2A18 18 0 0 1 2 4a2 2 0 0 1 2-2h3a2 2 0 0 1 2 2v3a2 2 0 0 1-.8 1.6l-.468.351a1 1 0 0 0-.292 1.233 14 14 0 0 0 6.392 6.384" />
                </Icon>
              </div>
              <div>
                <h3 className="text-lg font-bold mb-1">{phoneCard?.title || str(s, "phone_title")}</h3>
                <p className="text-lg font-medium mb-1 text-zinc-800">
                  <a href={phoneCard?.href || `tel:${phoneVal.replaceAll(" ", "")}`} className="hover:underline">{phoneVal}</a>
                </p>
                <p className="text-sm text-zinc-500">{phoneCard?.sub || str(s, "phone_sub")}</p>
              </div>
            </div>

            <div className={CARD}>
              <div className={CARD_ICON}>
                <Icon>
                  <path d="m22 7-8.991 5.727a2 2 0 0 1-2.009 0L2 7" />
                  <rect x="2" y="4" width="20" height="16" rx="2" />
                </Icon>
              </div>
              <div>
                <h3 className="text-lg font-bold mb-1">{emailCard?.title || str(s, "email_title")}</h3>
                <p className="text-lg font-medium mb-1 text-zinc-800">
                  <a href={emailCard?.href || `mailto:${emailVal}`} className="hover:underline">{emailVal}</a>
                </p>
                <p className="text-sm text-zinc-500">{emailCard?.sub || str(s, "email_sub")}</p>
              </div>
            </div>

            <div className={CARD}>
              <div className={CARD_ICON}>
                <Icon>
                  <path d="M20 10c0 4.993-5.539 10.193-7.399 11.799a1 1 0 0 1-1.202 0C9.539 20.193 4 14.993 4 10a8 8 0 0 1 16 0" />
                  <circle cx="12" cy="10" r="3" />
                </Icon>
              </div>
              <div>
                <h3 className="text-lg font-bold mb-1">{visitCard?.title || str(s, "visit_title")}</h3>
                <p className="text-lg font-medium mb-1 text-zinc-800">{visitVal}</p>
                <p className="text-sm text-zinc-500">{visitCard?.sub || str(s, "visit_sub")}</p>
              </div>
            </div>

            <div className="mt-8 pt-8 border-t border-zinc-200">
              <h3 className="text-lg font-bold mb-6 text-zinc-950">{str(s, "social_heading")}</h3>
              <div className="flex items-center gap-4">
                {socials.map(({ key, label, icon }) => {
                  const href = str(s, key);
                  return (
                    <a key={key} href={href || "#"} aria-label={label} {...(href ? { target: "_blank", rel: "noopener" } : {})} className={SOCIAL}>
                      <Icon className="w-5 h-5">{icon}</Icon>
                    </a>
                  );
                })}
              </div>
            </div>
          </div>

          <div className="p-8 sm:p-10 rounded-3xl border bg-white border-zinc-200">
            <ContactForm
              className="space-y-6"
              errorClassName="p-4 rounded-xl border bg-success/10 border-success/20 text-success text-sm font-medium"
              successBanner={<div className="p-4 rounded-xl border bg-brand/10 border-brand/25 text-brand text-sm font-medium">{str(s, "success_message")}</div>}
            >
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-6">
                <div className="space-y-2">
                  <label htmlFor={`contact-first-${id}`} className="text-sm font-bold text-zinc-700">First Name</label>
                  <input type="text" id={`contact-first-${id}`} name="contact[first_name]" className={INPUT} placeholder="John" />
                </div>
                <div className="space-y-2">
                  <label htmlFor={`contact-last-${id}`} className="text-sm font-bold text-zinc-700">Last Name</label>
                  <input type="text" id={`contact-last-${id}`} name="contact[last_name]" className={INPUT} placeholder="Doe" />
                </div>
              </div>

              <div className="space-y-2">
                <label htmlFor={`contact-email-${id}`} className="text-sm font-bold text-zinc-700">Email Address</label>
                <input type="email" id={`contact-email-${id}`} name="contact[email]" required className={INPUT} placeholder="john@example.com" />
              </div>

              <div className="space-y-2">
                <label htmlFor={`contact-body-${id}`} className="text-sm font-bold text-zinc-700">Message</label>
                <textarea id={`contact-body-${id}`} name="contact[body]" rows={4} required className={`${INPUT} resize-none`} placeholder="How can we help you?" />
              </div>

              <button type="submit" className="w-full py-4 px-6 rounded-xl font-bold uppercase tracking-widest flex items-center justify-center gap-2 transition-all hover:scale-[1.02] cursor-pointer bg-zinc-950 text-white hover:bg-brand">
                {str(s, "submit_label")}
                <Icon className="w-4 h-4">
                  <path d="M14.536 21.686a.5.5 0 0 0 .937-.024l6.5-19a.496.496 0 0 0-.635-.635l-19 6.5a.5.5 0 0 0-.024.937l7.93 3.18a2 2 0 0 1 1.112 1.11z" />
                  <path d="m21.854 2.147-10.94 10.939" />
                </Icon>
              </button>
            </ContactForm>
          </div>
        </div>
      </div>
    </section>
  );
}
