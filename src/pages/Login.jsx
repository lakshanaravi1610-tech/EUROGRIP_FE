import { useRef, useState } from "react";
import { post } from "../api.js";
import { ErrorNote, Eyebrow } from "../components/ui.jsx";
import { useI18n } from "../i18n.jsx";
import { ArrowRight, MessageSquareText, Phone, Smartphone } from "lucide-react";

const referralPattern = /^[a-f0-9]{32}$/;

function displayPhone(input) {
  const digits = input.replace(/\D/g, "");
  return digits.length >= 10 ? `+91${digits.slice(-10)}` : input;
}

export default function Login({ referral, expired, onSignIn }) {
  const { t } = useI18n();
  const phoneForm = useRef(null);
  const [phoneNumber, setPhone] = useState("");
  const [role, setRole] = useState(null);
  const [code, setCode] = useState("");
  const [error, setError] = useState(null);
  const [message, setMessage] = useState("");
  const [busy, setBusy] = useState(false);

  const referralCode = referral?.trim().toLowerCase() || null;
  const referralValid = referralCode !== null && referralPattern.test(referralCode);

  async function run(work) {
    setError(null);
    setMessage("");
    setBusy(true);
    try {
      await work();
    } catch (failure) {
      setError(failure);
      // The server forgets the pending sign-in when the account has the other role.
      if (failure.codes?.includes("auth.roleMismatch")) {
        setRole(null);
        setCode("");
      }
    } finally {
      setBusy(false);
    }
  }

  const requestCode = (nextRole) => run(async () => {
    await post("/auth/request-otp", {
      phoneNumber, role: nextRole, referralCode: referralValid ? referralCode : null,
    });
    setRole(nextRole);
    setCode("");
  });

  const chooseRole = (nextRole) => phoneForm.current.reportValidity() && requestCode(nextRole);

  function verify(event) {
    event.preventDefault();
    run(async () => onSignIn(await post("/auth/verify-otp", { code })));
  }

  return (
    <section className="auth-card" aria-labelledby="auth-title">
      <div className="auth-icon" aria-hidden="true">{role ? <MessageSquareText /> : <Smartphone />}</div>
      <Eyebrow>{t(role ? "auth.verifyEyebrow" : "auth.eyebrow")}</Eyebrow>
      <h1 className="auth-title" id="auth-title">{t(role ? "auth.verifyTitle" : "auth.title")}</h1>
      {expired && !error && <p className="form-error" role="alert">{t("common.sessionExpired")}</p>}
      {referralCode !== null && !referralValid && <p className="form-error" role="alert">{t("referral.invalid")}</p>}

      {!role ? (
        <>
          <p className="auth-description">{t("auth.description")}</p>
          <form className="auth-form" ref={phoneForm}
            onSubmit={(event) => { event.preventDefault(); setMessage(t("auth.chooseRole")); }}>
            <label htmlFor="phone-number">{t("auth.phone")}</label>
            <div className="phone-input">
              <span aria-hidden="true"><Phone /> +91</span>
              <input id="phone-number" type="tel" inputMode="tel" autoComplete="tel-national" maxLength="16" required
                placeholder="98765 43210" aria-describedby="phone-help"
                value={phoneNumber} onChange={(event) => setPhone(event.target.value)} />
            </div>
            <p className="input-hint" id="phone-help">{t("auth.phoneHint")}</p>
            <p className="input-hint">{t("auth.chooseRole")}</p>
            {message && <p className="form-error" role="alert">{message}</p>}
            <ErrorNote error={error} />
            {[["ADMIN", "auth.adminEntry"], ["MECHANIC", "auth.mechanicEntry"]].map(([value, label]) => (
              <button key={value} className="auth-submit" type="button" disabled={busy} onClick={() => chooseRole(value)}>
                <span>{t(label)}</span><span aria-hidden="true"><ArrowRight /></span>
              </button>
            ))}
          </form>
          <p className="auth-privacy">{t("auth.privacy")}</p>
        </>
      ) : (
        <>
          <p className="auth-description">{t("auth.codeSent")} <strong>{displayPhone(phoneNumber)}</strong>.</p>
          <form className="auth-form" onSubmit={verify}>
            <label htmlFor="otp-code">{t("auth.otp")}</label>
            <input className="otp-input" id="otp-code" inputMode="numeric" autoComplete="one-time-code"
              pattern="[0-9]{6}" minLength="6" maxLength="6" required autoFocus placeholder="••••••"
              value={code} onChange={(event) => setCode(event.target.value)} />
            <ErrorNote error={error} />
            <button className="auth-submit" type="submit" disabled={busy}>
              <span>{t("auth.verify")}</span><span aria-hidden="true"><ArrowRight /></span>
            </button>
          </form>
          <div className="resend-form">
            <button className="text-button" type="button" disabled={busy} onClick={() => requestCode(role)}>
              {t("auth.resend")}
            </button>
            <button className="text-button" type="button" onClick={() => { setRole(null); setError(null); }}>
              {t("auth.back")}
            </button>
          </div>
        </>
      )}
    </section>
  );
}
