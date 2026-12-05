/** snippets/juul1-faq-item.liquid (native details/summary accordion) */
export function FaqItem({ question, answer }: { question: string; answer: string }) {
  return (
    <details className="faq-item group rounded-2xl border border-zinc-200 bg-white open:bg-zinc-50 open:border-zinc-300 hover:border-zinc-300 transition-all duration-300">
      <summary className="w-full flex items-center justify-between text-left gap-3 p-6 cursor-pointer list-none [&::-webkit-details-marker]:hidden">
        <span className="text-sm sm:text-base font-bold text-zinc-950" dangerouslySetInnerHTML={{ __html: question }} />
        <span className="p-1.5 rounded-full border border-zinc-200 shrink-0 ml-4">
          <svg className="w-3.5 h-3.5 text-zinc-700" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round">
            <line x1="5" y1="12" x2="19" y2="12" />
            <line x1="12" y1="5" x2="12" y2="19" className="origin-center transition-all duration-300 group-open:rotate-90 group-open:opacity-0" />
          </svg>
        </span>
      </summary>
      <div className="px-6 pb-6 text-xs sm:text-sm font-light leading-relaxed text-zinc-500 border-t border-zinc-200 pt-4 text-left" dangerouslySetInnerHTML={{ __html: answer }} />
    </details>
  );
}
