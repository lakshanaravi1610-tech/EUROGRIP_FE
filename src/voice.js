import { useEffect, useRef, useState } from "react";
import { useI18n } from "./i18n.jsx";
import { navigate } from "./router.jsx";

/* Each command lists the page it opens for each role. Order matters: the first match wins. */
const commands = [
  { to: { MECHANIC: "/sales" }, terms: ["show my sales", "my sales", "sales", "मेरी बिक्री", "बिक्री दिखाओ", "என் விற்பனை", "விற்பனை"] },
  { to: { MECHANIC: "/orders/new" }, terms: ["order tyre", "order tire", "place order", "new order", "टायर ऑर्डर", "ऑर्डर दें", "ऑर्डर करो", "டயர் ஆர்டர்", "ஆர்டர் செய்", "புதிய ஆர்டர்"] },
  { to: { MECHANIC: "/catalogue" }, terms: ["catalogue", "catalog", "tyre list", "टायर सूची", "कैटलॉग", "டயர் பட்டியல்", "பட்டியல்"] },
  { to: { MECHANIC: "/rewards", ADMIN: "/admin/rewards" }, terms: ["rewards", "इनाम", "வெகுமதிகள்"] },
  { to: { MECHANIC: "/leaderboard", ADMIN: "/leaderboard" }, terms: ["leaderboard", "लीडरबोर्ड", "தரவரிசை"] },
  { to: { MECHANIC: "/vault" }, terms: ["cloud vault", "vault", "क्लाउड वॉल्ट", "वॉल्ट", "கிளவுட் வால்ட்", "வால்ட்"] },
  { to: { MECHANIC: "/", ADMIN: "/" }, terms: ["dashboard", "home", "डैशबोर्ड", "होम", "முகப்பு", "முகப்புப் பக்கம்"] },
  { to: { ADMIN: "/admin/inventory" }, terms: ["inventory", "इन्वेंटरी", "இருப்பு"] },
  { to: { ADMIN: "/admin/orders" }, terms: ["manage orders", "admin orders", "ऑर्डर प्रबंधन", "ஆர்டர்களை நிர்வகி"] },
  { to: { ADMIN: "/admin/analytics" }, terms: ["analytics", "campaigns", "विश्लेषण", "பகுப்பாய்வு"] },
  { to: { ADMIN: "/admin/economics" }, terms: ["program economics", "economics", "कार्यक्रम बजट", "பட்ஜெட்"] },
];
const readTerms = ["read this page", "read page", "read screen", "पेज पढ़ें", "स्क्रीन पढ़ें", "இந்தப் பக்கத்தைப் படி", "பக்கத்தைப் படிக்கவும்"];

export function matchCommand(transcript, role) {
  const spoken = transcript.toLocaleLowerCase().trim();
  if (readTerms.some((term) => spoken.includes(term))) return { read: true };
  const found = commands.find((command) => command.to[role] && command.terms.some((term) => spoken.includes(term)));
  return found ? { path: found.to[role] } : null;
}

export function useVoice(role) {
  const { t, locale } = useI18n();
  const [message, setMessage] = useState("");
  const [listening, setListening] = useState(false);
  const recognition = useRef(null);

  useEffect(() => () => {
    recognition.current?.abort();
    window.speechSynthesis?.cancel();
  }, []);

  useEffect(() => {
    if (!message || listening) return undefined;
    const timer = setTimeout(() => setMessage(""), 6000);
    return () => clearTimeout(timer);
  }, [message, listening]);

  function readPage() {
    if (!window.speechSynthesis || !window.SpeechSynthesisUtterance) return setMessage(t("voice.readUnavailable"));
    const text = document.querySelector("main")?.innerText.replace(/\s+/g, " ").trim();
    if (!text) return setMessage(t("voice.commandUnknown"));
    window.speechSynthesis.cancel();
    const utterance = new SpeechSynthesisUtterance(text);
    utterance.lang = locale;
    utterance.onerror = (event) => event.error !== "canceled" && setMessage(t("voice.error"));
    setMessage(t("voice.reading"));
    window.speechSynthesis.speak(utterance);
  }

  function handle(transcript) {
    const command = matchCommand(transcript, role);
    if (!command) return setMessage(t("voice.commandUnknown"));
    if (command.read) return readPage();
    setMessage("");
    navigate(command.path);
  }

  function toggle() {
    const Recognition = window.SpeechRecognition || window.webkitSpeechRecognition;
    if (!Recognition) return setMessage(t("voice.unavailable"));
    if (listening) return recognition.current.stop();
    const session = new Recognition();
    session.lang = locale;
    session.continuous = false;
    session.interimResults = false;
    session.maxAlternatives = 1;
    session.onstart = () => { setListening(true); setMessage(t("voice.listening")); };
    session.onend = () => { setListening(false); setMessage((value) => (value === t("voice.listening") ? "" : value)); };
    session.onerror = (event) => {
      if (event.error !== "aborted") setMessage(t(event.error === "no-speech" ? "voice.noSpeech" : "voice.error"));
    };
    session.onresult = (event) => {
      const transcript = event.results?.[0]?.[0]?.transcript;
      if (transcript) handle(transcript);
      else setMessage(t("voice.noSpeech"));
    };
    recognition.current = session;
    try { session.start(); } catch { setMessage(t("voice.error")); }
  }

  return { message, listening, toggle, readPage };
}
