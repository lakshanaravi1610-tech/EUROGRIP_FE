import { useState } from "react";
import { post } from "../api.js";
import { BackLink, ErrorNote, LoadState, PageHeading, Success } from "../components/ui.jsx";
import { useI18n } from "../i18n.jsx";
import useAction from "../useAction.js";
import useLoad from "../useLoad.js";
import { Crown } from "lucide-react";

export default function Subscription() {
  const { t, number } = useI18n();
  const overview = useLoad("/subscription");
  const action = useAction();
  const [requested, setRequested] = useState(false);

  async function request() {
    setRequested(await action.run(() => post("/subscription/request")));
    overview.reload();
  }

  const data = overview.data;
  return (
    <>
      <PageHeading eyebrow={t("subscription.eyebrow")} title={t("subscription.title")} description={t("subscription.description")}
        action={<BackLink to="/">{t("nav.home")}</BackLink>} />
      {requested && <Success>{t("subscription.requested")}</Success>}
      <ErrorNote error={action.error} />
      {!data ? <LoadState load={overview} /> : (
        <section className="subscription-card">
          <div className="subscription-card-heading">
            <span className="product-icon" aria-hidden="true"><Crown /></span>
            {data.status === "PENDING"
              ? <span className="order-status status-pending">{t("subscription.pending")}</span>
              : <span className="role-badge">{t(data.status === "ACTIVE" ? "subscription.active" : "subscription.free")}</span>}
          </div>
          <h2>{t("subscription.premium")}</h2>
          <p className="subscription-discount">
            <strong>{number(data.discountPercent)}%</strong><span>{t("subscription.orderDiscount")}</span>
          </p>
          <ul className="subscription-benefits">
            <li>{t("subscription.benefitDiscount")}</li>
            <li>{t("subscription.benefitPriority")}</li>
            <li>{t("subscription.benefitBadge")}</li>
          </ul>
          <p className="sales-note">{t("subscription.approvalNote")}</p>
          {data.status === "INACTIVE" && (
            <button className="primary-link" type="button" disabled={action.busy} onClick={request}>
              {t("subscription.request")}
            </button>
          )}
        </section>
      )}
    </>
  );
}
