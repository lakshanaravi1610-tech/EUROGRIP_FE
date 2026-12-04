import { createContext, useContext, useEffect, useMemo, useState } from "react";
import en from "./i18n/messages_en.properties?raw";
import hi from "./i18n/messages_hi.properties?raw";
import ta from "./i18n/messages_ta.properties?raw";
import { parseProperties } from "./i18n/properties.js";

const dictionaries = { en: parseProperties(en), hi: parseProperties(hi), ta: parseProperties(ta) };
const locales = { en: "en-IN", hi: "hi-IN", ta: "ta-IN" };
const storageKey = "eurogrip-language";

export const languages = [["en", "EN"], ["hi", "हिं"], ["ta", "த"]];

const LanguageContext = createContext(null);

function storedLanguage() {
  const value = localStorage.getItem(storageKey);
  return dictionaries[value] ? value : "en";
}

export function LanguageProvider({ children }) {
  const [lang, setLang] = useState(storedLanguage);

  useEffect(() => {
    document.documentElement.lang = lang;
    localStorage.setItem(storageKey, lang);
  }, [lang]);

  const value = useMemo(() => {
    const locale = locales[lang];
    const has = (key) => key in dictionaries.en;
    /* Unknown keys come back unchanged, so plain server messages can be passed through. */
    const t = (key, ...args) => {
      const text = dictionaries[lang][key] ?? dictionaries.en[key] ?? key;
      return args.reduce((result, arg, index) => result.replaceAll(`{${index}}`, arg), text);
    };
    const money = (amount) =>
      new Intl.NumberFormat("en-IN", { style: "currency", currency: "INR" }).format(amount);
    const number = (amount) => new Intl.NumberFormat("en-IN").format(amount);
    const date = (input) => new Date(input.length === 10 ? `${input}T00:00:00` : input)
      .toLocaleDateString(locale, { day: "numeric", month: "short", year: "numeric" });
    const dateTime = (input) => new Date(input)
      .toLocaleString(locale, { dateStyle: "medium", timeStyle: "short" });
    const errorText = (error) => {
      if (error.codes?.length && error.codes.every(has)) return error.codes.map((code) => t(code)).join(" ");
      return t(error.message);
    };
    return { lang, setLang, locale, t, has, money, number, date, dateTime, errorText };
  }, [lang]);

  return <LanguageContext.Provider value={value}>{children}</LanguageContext.Provider>;
}

export const useI18n = () => useContext(LanguageContext);
