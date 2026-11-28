"use client";

import {
  LANGUAGES,
  useLanguage,
  useTranslatingBusy,
  type LangCode,
} from "@/lib/i18n";
import CustomSelect from "./inputs/CustomSelect";

function FlagIcon({ code }: { code: LangCode }) {
  switch (code) {
    case "id":
      return (
        <svg className="lang-flag" viewBox="0 0 24 16" aria-hidden="true">
          <rect width="24" height="8" fill="#DC2626" />
          <rect y="8" width="24" height="8" fill="#FFFFFF" />
        </svg>
      );
    case "en":
      return (
        <svg className="lang-flag" viewBox="0 0 24 16" aria-hidden="true">
          <rect width="24" height="16" fill="#012169" />
          <path d="M0 0L24 16M24 0L0 16" stroke="#FFFFFF" strokeWidth="3.2" />
          <path d="M0 0L24 16M24 0L0 16" stroke="#C8102E" strokeWidth="1.6" />
          <path d="M12 0V16M0 8H24" stroke="#FFFFFF" strokeWidth="5" />
          <path d="M12 0V16M0 8H24" stroke="#C8102E" strokeWidth="3" />
        </svg>
      );
    case "ja":
      return (
        <svg className="lang-flag" viewBox="0 0 24 16" aria-hidden="true">
          <rect width="24" height="16" fill="#FFFFFF" />
          <circle cx="12" cy="8" r="4.5" fill="#BC002D" />
        </svg>
      );
    case "ko":
      return (
        <svg className="lang-flag" viewBox="0 0 24 16" aria-hidden="true">
          <rect width="24" height="16" fill="#FFFFFF" />
          <path d="M8.5 8a3.5 3.5 0 0 1 7 0a1.75 1.75 0 0 1-3.5 0a1.75 1.75 0 0 0-3.5 0Z" fill="#CD2E3A" />
          <path d="M15.5 8a3.5 3.5 0 0 1-7 0a1.75 1.75 0 0 1 3.5 0a1.75 1.75 0 0 0 3.5 0Z" fill="#0047A0" />
          <path d="M3.2 4.8L5.6 2.4M4.1 5.7L6.5 3.3M18.4 2.4L20.8 4.8M17.5 3.3L19.9 5.7M3.2 11.2L5.6 13.6M4.1 10.3L6.5 12.7M18.4 13.6L20.8 11.2M17.5 12.7L19.9 10.3" stroke="#111827" strokeWidth="0.9" />
        </svg>
      );
    case "zh":
      return (
        <svg className="lang-flag" viewBox="0 0 24 16" aria-hidden="true">
          <rect width="24" height="16" fill="#DE2910" />
          <polygon
            points="5,2.4 5.7,4.5 7.9,4.5 6.1,5.8 6.8,7.9 5,6.6 3.2,7.9 3.9,5.8 2.1,4.5 4.3,4.5"
            fill="#FFDE00"
          />
          <circle cx="9.8" cy="2.6" r="0.7" fill="#FFDE00" />
          <circle cx="11.2" cy="4.2" r="0.7" fill="#FFDE00" />
          <circle cx="11.2" cy="6.2" r="0.7" fill="#FFDE00" />
          <circle cx="9.8" cy="7.8" r="0.7" fill="#FFDE00" />
        </svg>
      );
    case "de":
      return (
        <svg className="lang-flag" viewBox="0 0 24 16" aria-hidden="true">
          <rect width="24" height="5.34" fill="#111827" />
          <rect y="5.33" width="24" height="5.34" fill="#DD0000" />
          <rect y="10.66" width="24" height="5.34" fill="#FFCE00" />
        </svg>
      );
  }
}

export default function LanguageSwitcher() {
  const { lang, setLang } = useLanguage();
  const busy = useTranslatingBusy();

  return (
    <div
      className={`lang-picker ${busy ? "is-translating" : ""}`}
      data-no-translate="true"
    >
      <CustomSelect
        ariaLabel="Pilih bahasa"
        compact
        noTranslate
        value={lang}
        onChange={(value) => setLang(value as LangCode)}
        options={LANGUAGES.map((item) => ({
          value: item.code,
          label: item.upper,
          description: item.nativeName,
          icon: <FlagIcon code={item.code} />,
        }))}
      />
    </div>
  );
}
