import { useRef, useState } from "react";
import { BackLink, LoadState, PageHeading } from "../components/ui.jsx";
import { useI18n } from "../i18n.jsx";
import useLoad from "../useLoad.js";
import { Handshake } from "lucide-react";

export default function Referrals() {
  const { t, number } = useI18n();
  const summary = useLoad("/referrals/me");
  const input = useRef(null);
  const [status, setStatus] = useState("");
  const url = summary.data ? `${window.location.origin}/signup?ref=${summary.data.referralCode}` : "";

  async function share() {
    try {
      if (navigator.share) {
        await navigator.share({ title: t("referral.shareTitle"), url });
        return setStatus(t("referral.shared"));
      }
      if (navigator.clipboard && window.isSecureContext) {
        await navigator.clipboard.writeText(url);
        return setStatus(t("referral.copied"));
      }
    } catch (error) {
      if (error.name === "AbortError") return undefined;
    }
    input.current.select();
    return setStatus(t("referral.manualCopy"));
  }

  return (
    <>
      <PageHeading eyebrow={t("referral.eyebrow")} title={t("referral.title")} description={t("referral.description")}
        action={<BackLink to="/">{t("nav.home")}</BackLink>} />
      {!summary.data ? <LoadState load={summary} /> : (
        <section className="subscription-card">
          <h2>{t("referral.linkTitle")}</h2>
          <p className="subscription-note">{t("referral.linkDescription")}</p>
          <div className="form-field">
            <label htmlFor="referral-link">{t("referral.linkLabel")}</label>
            <input id="referral-link" ref={input} readOnly value={url} onFocus={(event) => event.target.select()} />
          </div>
          <div className="form-actions">
            <button className="primary-link" type="button" onClick={share}>{t("referral.share")}</button>
          </div>
          <p className="subscription-note" role="status" aria-live="polite">{status}</p>
          <div className="rewards-balance">
            <span className="metric-icon" aria-hidden="true"><Handshake /></span>
            <div>
              <p>{t("referral.verifiedSignups")}</p>
              <strong>{number(summary.data.verifiedSignups)}</strong>
            </div>
          </div>
        </section>
      )}
    </>
  );
}
