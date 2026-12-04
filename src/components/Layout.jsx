import { useEffect, useRef, useState } from "react";
import { languages, useI18n } from "../i18n.jsx";
import { useOutbox } from "../offline/queue.js";
import { Link, useLocation } from "../router.jsx";
import { useVoice } from "../voice.js";
import { navFor } from "../routes.js";
import { useOnline } from "./ui.jsx";
import { Mic, Moon, Square, Sun } from "lucide-react";

function Brand() {
  const { t } = useI18n();
  return (
    <Link className="brand" to="/">
      <span className="brand-mark" aria-hidden="true">
        <svg viewBox="0 0 40 40" focusable="false">
          <circle cx="20" cy="20" r="15" fill="none" stroke="currentColor" strokeWidth="4" />
          <circle cx="20" cy="20" r="5" fill="currentColor" />
          <path d="M20 2v7M20 31v7M2 20h7M31 20h7M7.3 7.3l5 5m15.4 15.4 5 5m0-25.4-5 5m-15.4 15.4-5 5"
            fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" />
        </svg>
      </span>
      <span className="brand-name">{t("app.name")}</span>
    </Link>
  );
}

function SyncBadge({ ownerId }) {
  const { t } = useI18n();
  const online = useOnline();
  const outbox = useOutbox(ownerId);
  let label = t("offline.status.online");
  if (!outbox.available) label = t("offline.status.unavailable");
  else if (!online) label = t("offline.status.offline");
  else if (outbox.syncing) label = t("offline.status.syncing");
  else if (outbox.attention) label = t("offline.status.attention", outbox.attention);
  else if (outbox.pending) label = t("offline.status.pending", outbox.pending);
  return (
    <Link className={`sync-status${online ? "" : " is-offline"}`} to="/offline" role="status"
      title={`${t("offline.openQueue")}: ${label}`}>
      {label}
    </Link>
  );
}

function useTheme() {
  const [theme, setTheme] = useState(document.documentElement.dataset.theme);
  const toggle = () => {
    const next = theme === "dark" ? "light" : "dark";
    document.documentElement.dataset.theme = next;
    document.querySelector('meta[name="theme-color"]')?.setAttribute("content", next === "dark" ? "#111a15" : "#f5f7f3");
    localStorage.setItem("eurogrip-theme", next);
    setTheme(next);
  };
  return [theme, toggle];
}

export default function Layout({ user, onSignOut, mainClass, children }) {
  const { t, lang, setLang } = useI18n();
  const { pathname } = useLocation();
  const [theme, toggleTheme] = useTheme();
  // Signed-out commands lead to protected pages, which open the sign-in screen.
  const voice = useVoice(user?.role ?? "MECHANIC");
  const listenLabel = t(voice.listening ? "voice.stop" : "voice.listen");
  const menu = useRef(null);

  // On a narrow screen the menu scrolls sideways; keep the open page in view.
  useEffect(() => {
    const current = menu.current?.querySelector("[aria-current]");
    if (current) menu.current.scrollLeft = current.offsetLeft - (menu.current.clientWidth - current.offsetWidth) / 2;
  }, [pathname, lang, user?.id]);

  return (
    <div className="page-shell">
      <header className="site-header">
        <Brand />
        <div className="header-actions">
          {user?.role === "MECHANIC" && <SyncBadge ownerId={user.id} />}
          {!user && <Link className="header-login" to="/login">{t("auth.signin")}</Link>}
          <div className="language-switch" role="group" aria-label={t("nav.language")}>
            {languages.map(([code, label]) => (
              <button key={code} type="button" lang={code} aria-pressed={lang === code} onClick={() => setLang(code)}>
                {label}
              </button>
            ))}
          </div>
          <button className="icon-button" type="button" onClick={toggleTheme}
            aria-label={t("theme.toggle")} title={t("theme.toggle")}>
            <span aria-hidden="true">{theme === "dark" ? <Sun /> : <Moon />}</span>
          </button>
          <button className="icon-button" type="button" onClick={voice.toggle} aria-pressed={voice.listening}
            aria-label={listenLabel} title={listenLabel}>
            <span aria-hidden="true">{voice.listening ? <Square /> : <Mic />}</span>
          </button>
        </div>
      </header>
      {user && (
        <nav className="main-nav" ref={menu} aria-label={t("nav.main")}>
          {navFor(user.role).map((item) => (
            <Link key={item.path} to={item.path} aria-current={item.isCurrent(pathname) ? "page" : undefined}>
              {t(item.label)}
            </Link>
          ))}
          <button type="button" className="text-button sign-out" onClick={onSignOut}>{t("auth.logout")}</button>
        </nav>
      )}
      <main className={mainClass ?? "content-main"}>{children}</main>
      <footer className="site-footer">
        <span className="footer-dot" aria-hidden="true" />
        <p>{t("footer.note")}</p>
        <button className="text-button" type="button" onClick={voice.readPage}>{t("voice.read")}</button>
      </footer>
      <p className={voice.message ? "toast" : "sr-only"} role="status" aria-live="polite">{voice.message}</p>
    </div>
  );
}
