import { useLang } from '@/i18n';

export default function LanguageToggle() {
  const { lang, setLang } = useLang();

  return (
    <div
      role="group"
      aria-label="Language"
      className="relative flex items-center rounded-full border border-white/10 bg-white/5 backdrop-blur-md p-1 shadow-[inset_0_2px_6px_rgba(0,0,0,0.35)] select-none"
      dir="ltr"
    >
      <span
        aria-hidden="true"
        className="absolute top-1 bottom-1 w-[calc(50%-4px)] rounded-full bg-[#d4b896] shadow-[0_4px_12px_rgba(212,184,150,0.35)] transition-all duration-300 ease-out"
        style={{ left: lang === 'ar' ? '4px' : 'calc(50%)' }}
      />
      <button
        type="button"
        onClick={() => setLang('ar')}
        className={`relative z-10 px-3.5 py-1.5 rounded-full text-xs font-bold transition-colors duration-300 ${
          lang === 'ar' ? 'text-[#2a241f]' : 'text-[#a8a19b] hover:text-[#f4f0ea]'
        }`}
      >
        عربي
      </button>
      <button
        type="button"
        onClick={() => setLang('en')}
        className={`relative z-10 px-3.5 py-1.5 rounded-full text-xs font-bold transition-colors duration-300 ${
          lang === 'en' ? 'text-[#2a241f]' : 'text-[#a8a19b] hover:text-[#f4f0ea]'
        }`}
      >
        EN
      </button>
    </div>
  );
}
