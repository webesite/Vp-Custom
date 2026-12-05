import type { SectionProps } from "../index";
import { str } from "@/lib/theme/settings";
import { brandStyle } from "./WholesaleHero";
import { ContactForm } from "./PageClient";

const INPUT = "w-full px-4 py-3.5 rounded-xl border text-xs focus:outline-none focus:ring-2 transition-all bg-zinc-100/50 border-zinc-200 focus:ring-brand focus:bg-white text-zinc-900 placeholder-zinc-400";
const SELECT = "w-full px-4 py-3.5 rounded-xl border text-xs focus:outline-none focus:ring-2 transition-all appearance-none cursor-pointer bg-zinc-100/50 border-zinc-200 focus:ring-brand text-zinc-900";
const LABEL = "text-[10px] font-black uppercase tracking-wider text-zinc-700";

/** `setting | strip | newline_to_br | split: '<br />'`, then `strip_newlines | strip`, blanks skipped. */
const options = (v: string) => v.trim().split(/\r?\n/).map((o) => o.trim()).filter(Boolean);

/** sections/wholesale-form.liquid (`{% form 'contact' %}` → /api/contact) */
export default function WholesaleForm({ section, ctx }: SectionProps) {
  const s = section.settings;
  const id = section.id;
  const field = (key: string, name: string, type = "text") => (
    <div className="space-y-2 text-left">
      <label htmlFor={`ws-${key}-${id}`} className={LABEL}>{str(s, `${key === "first" ? "first_name" : key === "last" ? "last_name" : key}_label`)}</label>
      <input type={type} required id={`ws-${key}-${id}`} name={name} className={INPUT} placeholder={str(s, `${key === "first" ? "first_name" : key === "last" ? "last_name" : key}_placeholder`)} />
    </div>
  );
  const volumeSelected = str(s, "volume_selected");
  return (
    <section id="apply" className="py-16 md:py-24 transition-colors duration-500 scroll-mt-24 bg-white" style={brandStyle(str(s, "brand_color"))}>
      <div className="max-w-4xl mx-auto px-6 sm:px-8">
        <div className="p-6 sm:p-8 md:p-12 rounded-[2.5rem] border shadow-2xl transition-all relative overflow-hidden bg-zinc-50/50 border-zinc-200/80">
          <div className="absolute top-0 right-0 w-[200px] h-[200px] bg-brand/5 rounded-full blur-[80px] pointer-events-none"></div>
          <div className="text-center max-w-2xl mx-auto mb-8 sm:mb-12 space-y-3">
            <h2 className="text-3xl sm:text-4xl font-black tracking-tight text-zinc-950">{str(s, "heading")}</h2>
            <div className="w-16 h-1 bg-gradient-to-r from-brand to-brand-dark mx-auto rounded-full"></div>
            <p className="text-xs sm:text-sm font-medium text-zinc-500">{str(s, "subtitle")}</p>
          </div>

          <ContactForm
            className="space-y-6"
            errorClassName="p-5 rounded-2xl border bg-brand/10 border-brand/20 text-brand text-sm font-medium"
            successView={
              <div className="text-center py-12 space-y-6">
                <div className="w-20 h-20 rounded-full flex items-center justify-center mx-auto bg-success/15 text-success">
                  <svg className="w-10 h-10" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                    <circle cx="12" cy="12" r="10" />
                    <path d="m9 12 2 2 4-4" />
                  </svg>
                </div>
                <h3 className="text-2xl sm:text-3xl font-black tracking-tight text-zinc-950">{str(s, "success_heading")}</h3>
                <p className="text-sm max-w-md mx-auto text-zinc-500">{str(s, "success_message")}</p>
                <a href={`${ctx?.path ?? ""}#apply`} className="inline-block mt-2 font-black text-[11px] tracking-widest uppercase text-brand hover:text-brand-dark transition-colors">{str(s, "resubmit_label")}</a>
              </div>
            }
          >
            <input type="hidden" name="contact[Inquiry type]" value={str(s, "inquiry_type")} />

            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              {field("first", "contact[First name]")}
              {field("last", "contact[Last name]")}
            </div>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              {field("business", "contact[Business name]")}
              {field("trn", "contact[Trade license / TRN]")}
            </div>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              {field("email", "contact[email]", "email")}
              {field("phone", "contact[Phone]", "tel")}
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              <div className="space-y-2 text-left">
                <label htmlFor={`ws-type-${id}`} className={LABEL}>{str(s, "business_type_label")}</label>
                <select id={`ws-type-${id}`} name="contact[Business type]" className={SELECT}>
                  {options(str(s, "business_type_options")).map((o) => (
                    <option key={o} value={o}>{o}</option>
                  ))}
                </select>
              </div>
              <div className="space-y-2 text-left">
                <label htmlFor={`ws-volume-${id}`} className={LABEL}>{str(s, "volume_label")}</label>
                <select id={`ws-volume-${id}`} name="contact[Est. monthly volume]" className={SELECT} defaultValue={options(str(s, "volume_options")).includes(volumeSelected) ? volumeSelected : undefined}>
                  {options(str(s, "volume_options")).map((o) => (
                    <option key={o} value={o}>{o}</option>
                  ))}
                </select>
              </div>
            </div>

            <div className="space-y-2 text-left">
              <label htmlFor={`ws-body-${id}`} className={LABEL}>{str(s, "details_label")}</label>
              <textarea id={`ws-body-${id}`} name="contact[body]" rows={4} className={`${INPUT.replace("transition-all", "transition-all resize-none")}`} placeholder={str(s, "details_placeholder")} />
            </div>

            <button type="submit" className="w-full py-5 rounded-2xl font-black text-xs uppercase tracking-widest transition-all duration-300 flex items-center justify-center gap-2 cursor-pointer bg-zinc-950 text-white hover:bg-brand shadow-xl">
              {str(s, "submit_label")}
              <svg className="w-4 h-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                <path d="M5 12h14" />
                <path d="m12 5 7 7-7 7" />
              </svg>
            </button>
          </ContactForm>
        </div>
      </div>
    </section>
  );
}
