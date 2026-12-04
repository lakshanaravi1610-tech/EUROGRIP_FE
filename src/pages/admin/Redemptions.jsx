import { useState } from "react";
import { post } from "../../api.js";
import { BackLink, EmptyState, ErrorNote, LoadState, PageHeading, Pager } from "../../components/ui.jsx";
import { useI18n } from "../../i18n.jsx";
import useAction from "../../useAction.js";
import useLoad from "../../useLoad.js";
import { Gift } from "lucide-react";

const badge = { PENDING: "status-pending", FULFILLED: "status-delivered", CANCELLED: "status-cancelled" };

export default function Redemptions() {
  const { t, number, dateTime } = useI18n();
  const [page, setPage] = useState(0);
  const redemptions = useLoad(`/admin/reward-redemptions?size=20&sort=requestedAt,desc&page=${page}`);
  const action = useAction();

  async function change(id, step) {
    await action.run(() => post(`/admin/reward-redemptions/${id}/${step}`));
    redemptions.reload();
  }

  return (
    <>
      <PageHeading eyebrow={t("admin.eyebrow")} title={t("admin.rewardRequests")} description={t("admin.rewardRequestsDescription")}
        action={<BackLink to="/admin/rewards">{t("admin.rewards")}</BackLink>} />
      <ErrorNote error={action.error} />
      {!redemptions.data && <LoadState load={redemptions} />}
      {redemptions.data?.totalElements === 0 && (
        <EmptyState icon={<Gift />} title={t("admin.rewardRequestsEmpty")} copy={t("admin.rewardRequestsEmptyCopy")} />
      )}
      {redemptions.data && (
        <>
          <section className="orders-list">
            {redemptions.data.content.map((redemption) => (
              <article className="order-card" key={redemption.id}>
                <div className="order-card-heading">
                  <div>
                    <p className="product-sku">{redemption.rewardName}</p>
                    <p className="order-owner">{t("order.shopPhone")}: <strong>{redemption.phoneNumber}</strong></p>
                    <time className="order-date" dateTime={redemption.requestedAt}>{dateTime(redemption.requestedAt)}</time>
                  </div>
                  <span className={`order-status ${badge[redemption.status]}`}>
                    {t(`rewards.status.${redemption.status.toLowerCase()}`)}
                  </span>
                </div>
                <p className="reward-description">{t("sales.points")}: <strong>{number(redemption.pointsSpent)}</strong></p>
                {redemption.status === "PENDING" && (
                  <div className="redemption-actions">
                    <button className="secondary-link" type="button" disabled={action.busy}
                      onClick={() => change(redemption.id, "fulfill")}>{t("admin.fulfillReward")}</button>
                    <button className="secondary-link" type="button" disabled={action.busy}
                      onClick={() => change(redemption.id, "cancel")}>{t("admin.cancelReward")}</button>
                  </div>
                )}
              </article>
            ))}
          </section>
          <Pager page={page} totalPages={redemptions.data.totalPages} onChange={setPage} />
        </>
      )}
    </>
  );
}
