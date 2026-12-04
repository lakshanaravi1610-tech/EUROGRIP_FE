import { useState } from "react";
import { post, put } from "../../api.js";
import { BackLink, EmptyState, ErrorNote, Field, LoadState, PageHeading, Pager, Success } from "../../components/ui.jsx";
import { useI18n } from "../../i18n.jsx";
import useAction from "../../useAction.js";
import useLoad from "../../useLoad.js";
import { Crown } from "lucide-react";

const badge = { PENDING: "status-pending", ACTIVE: "status-delivered", INACTIVE: "status-cancelled" };
const steps = { PENDING: ["activate", "subscription.activate"], ACTIVE: ["deactivate", "subscription.deactivate"] };

function PlanForm({ plan }) {
  const { t } = useI18n();
  const [discountPercent, setDiscount] = useState(plan.discountPercent);
  const [saved, setSaved] = useState(false);
  const action = useAction();

  async function submit(event) {
    event.preventDefault();
    setSaved(false);
    setSaved(await action.run(() => put("/admin/subscriptions/plan", { discountPercent })));
  }

  return (
    <>
      <form className="plan-discount-form" onSubmit={submit}>
        <Field id="discountPercent" label={t("subscription.discountPercent")}>
          <input id="discountPercent" type="number" min="0" max="50" step="0.01" required value={discountPercent}
            onChange={(event) => { setDiscount(event.target.value); setSaved(false); }} />
        </Field>
        <button className="primary-link" type="submit" disabled={action.busy}>{t("common.save")}</button>
      </form>
      {saved && <Success>{t("subscription.planSaved")}</Success>}
      <ErrorNote error={action.error} />
    </>
  );
}

export default function Subscriptions() {
  const { t, dateTime } = useI18n();
  const [page, setPage] = useState(0);
  const plan = useLoad("/admin/subscriptions/plan");
  const list = useLoad(`/admin/subscriptions?size=20&sort=requestedAt,desc&page=${page}`);
  const action = useAction();

  async function change(ownerId, step) {
    await action.run(() => post(`/admin/subscriptions/${ownerId}/${step}`));
    list.reload();
  }

  return (
    <>
      <PageHeading eyebrow={t("admin.eyebrow")} title={t("admin.subscriptions")} description={t("admin.subscriptionsDescription")}
        action={<BackLink to="/">{t("nav.home")}</BackLink>} />
      <section className="subscription-admin-card">
        <h2>{t("subscription.planSettings")}</h2>
        {plan.data ? <PlanForm plan={plan.data} /> : <LoadState load={plan} />}
      </section>
      <h2 className="list-heading">{t("subscription.requests")}</h2>
      <ErrorNote error={action.error} />
      {!list.data && <LoadState load={list} />}
      {list.data?.totalElements === 0 && (
        <EmptyState icon={<Crown />} title={t("subscription.noRequests")} copy={t("subscription.noRequestsCopy")} />
      )}
      {list.data && (
        <>
          <section className="subscription-list">
            {list.data.content.map((item) => (
              <article className="order-card subscription-row" key={item.ownerId}>
                <div>
                  <p className="order-owner">{t("order.shopPhone")}: <strong>{item.phoneNumber}</strong></p>
                  <time className="order-date" dateTime={item.requestedAt}>{dateTime(item.requestedAt)}</time>
                </div>
                <span className={`order-status ${badge[item.status]}`}>{t(`subscription.status.${item.status.toLowerCase()}`)}</span>
                {steps[item.status] && (
                  <button className="secondary-link" type="button" disabled={action.busy}
                    onClick={() => change(item.ownerId, steps[item.status][0])}>{t(steps[item.status][1])}</button>
                )}
              </article>
            ))}
          </section>
          <Pager page={page} totalPages={list.data.totalPages} onChange={setPage} />
        </>
      )}
    </>
  );
}
