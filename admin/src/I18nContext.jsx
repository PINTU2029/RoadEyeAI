import { createContext, useContext, useEffect, useState } from "react";
import en from './i18n/en.json';
import hi from './i18n/hi.json';
import mr from './i18n/mr.json';

const translations = { en, hi, mr };
const I18nContext = createContext();

export function I18nProvider({ children }) {
  const [lang, setLang] = useState(() => localStorage.getItem('traffic_lang') || 'en');

  useEffect(() => {
    localStorage.setItem('traffic_lang', lang);
  }, [lang]);

  const t = (path) => {
    return path.split('.').reduce((acc, part) => acc && acc[part], translations[lang]) || path;
  };

  return (
    <I18nContext.Provider value={{ t, lang, setLang }}>
      {children}
    </I18nContext.Provider>
  );
}

export function useTranslation() {
  const context = useContext(I18nContext);
  if (!context) {
    throw new Error("useTranslation must be used within an I18nProvider");
  }
  return context;
}
