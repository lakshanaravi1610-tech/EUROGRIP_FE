import { useEffect, useRef, useState } from "react";
import { post, put } from "../api.js";
import { ErrorNote, Eyebrow } from "../components/ui.jsx";
import { useI18n } from "../i18n.jsx";
import { Link } from "../router.jsx";
import { ArrowRight, Eye, EyeOff, LockKeyhole, Phone, UserPlus } from "lucide-react";

const referralPattern = /^[a-f0-9]{32}$/;
const minimumPassword = 8;

/* Sign in and create account share this card; the address decides which one is shown. */
export default function Login({ signup, referral, expired, onSignIn }) {
  const { t } = useI18n();
  const [shopName, setShopName] = useState("");
  const [phoneNumber, setPhone] = useState("");
  const [password, setPassword] = useState("");
  const [repeat, setRepeat] = useState("");
  const [visible, setVisible] = useState(false);
  const [error, setError] = useState(null);
  const [busy, setBusy] = useState(false);

  // An invitation is kept while the visitor switches between the two forms.
  const invitation = useRef(null);
  if (referral !== null) invitation.current = referral.trim().toLowerCase();
  const invited = invitation.current;
  const invitationValid = invited !== null && referralPattern.test(invited);
  const signupPath = invited === null ? "/signup" : `/signup?ref=${encodeURIComponent(invited)}`;

  useEffect(() => {
    setPassword("");
    setRepeat("");
    setVisible(false);
    setError(null);
  }, [signup]);

  async function submit(event) {
    event.preventDefault();
    if (signup && password !== repeat) return setError({ message: "auth.passwordMismatch" });
    setError(null);
    setBusy(true);
    try {
      if (!signup) {
        onSignIn(await post("/auth/sign-in", { phoneNumber, password }));
      } else {
        const user = await post("/auth/sign-up", {
          phoneNumber, password, referralCode: invitationValid ? invited : null,
        });
        // The account exists now. A shop name that cannot be saved can be added on the profile page.
        await put("/shop-profile", { name: shopName.trim(), city: "", state: "" }).catch(() => {});
        onSignIn(user);
      }
    } catch (failure) {
      setError(failure);
      setBusy(false);
    }
    return undefined;
  }

  const passwordType = visible ? "text" : "password";

  return (
    <section className="auth-card" aria-labelledby="auth-title">
      <nav className="auth-tabs">
        <Link to="/login" aria-current={signup ? undefined : "page"}>{t("auth.signin")}</Link>
        <Link to={signupPath} aria-current={signup ? "page" : undefined}>{t("auth.signup")}</Link>
      </nav>
      <div className="auth-icon" aria-hidden="true">{signup ? <UserPlus /> : <LockKeyhole />}</div>
      <Eyebrow>{t("auth.eyebrow")}</Eyebrow>
      <h1 className="auth-title" id="auth-title">{t(signup ? "auth.signupTitle" : "auth.title")}</h1>
      <p className="auth-description">{t(signup ? "auth.signupDescription" : "auth.description")}</p>
      {expired && !error && <p className="form-error" role="alert">{t("common.sessionExpired")}</p>}
      {signup && invited !== null && !invitationValid && <p className="form-error" role="alert">{t("referral.invalid")}</p>}

      <form className="auth-form" onSubmit={submit}>
        {signup && (
          <>
            <label htmlFor="shop-name">{t("auth.shopName")}</label>
            <input className="auth-input" id="shop-name" autoComplete="organization" maxLength="160" required
              pattern=".*\S.*" value={shopName} onChange={(event) => setShopName(event.target.value)} />
          </>
        )}
        <label htmlFor="phone-number">{t("auth.phone")}</label>
        <div className="phone-input">
          <span aria-hidden="true"><Phone /> +91</span>
          <input id="phone-number" type="tel" inputMode="tel" autoComplete="username" maxLength="16" required
            placeholder="98765 43210" aria-describedby="phone-help"
            value={phoneNumber} onChange={(event) => setPhone(event.target.value)} />
        </div>
        <p className="input-hint" id="phone-help">{t("auth.phoneHint")}</p>
        <label htmlFor="password">{t("auth.password")}</label>
        <div className="phone-input">
          <input id="password" type={passwordType} autoComplete={signup ? "new-password" : "current-password"} required
            minLength={signup ? minimumPassword : undefined} maxLength="72"
            aria-describedby={signup ? "password-help" : undefined}
            value={password} onChange={(event) => setPassword(event.target.value)} />
          <button className="reveal" type="button" aria-pressed={visible} title={t("auth.showPassword")}
            aria-label={t("auth.showPassword")} onClick={() => setVisible(!visible)}>
            {visible ? <EyeOff aria-hidden="true" /> : <Eye aria-hidden="true" />}
          </button>
        </div>
        {signup && (
          <>
            <p className="input-hint" id="password-help">{t("auth.passwordHint")}</p>
            <label htmlFor="repeat-password">{t("auth.confirmPassword")}</label>
            <input className="auth-input" id="repeat-password" type={passwordType} autoComplete="new-password" required
              maxLength="72" value={repeat} onChange={(event) => setRepeat(event.target.value)} />
          </>
        )}
        <ErrorNote error={error} />
        <button className="auth-submit" type="submit" disabled={busy}>
          <span>{t(signup ? "auth.signup" : "auth.signin")}</span><span aria-hidden="true"><ArrowRight /></span>
        </button>
      </form>

      <p className="auth-switch">
        {t(signup ? "auth.haveAccount" : "auth.noAccount")}{" "}
        <Link to={signup ? "/login" : signupPath}>{t(signup ? "auth.signin" : "auth.signup")}</Link>
      </p>
      <p className="auth-privacy">{t("auth.privacy")}</p>
    </section>
  );
}
