import { useState } from "react";
import { post } from "../api.js";
import { BackLink, EmptyState, ErrorNote, LoadState, PageHeading, Pager, Success, Table } from "../components/ui.jsx";
import { useI18n } from "../i18n.jsx";
import useAction from "../useAction.js";
import useLoad from "../useLoad.js";
import { Gift, ShoppingBag, Star, Wrench } from "lucide-react";

export default function Rewards() {
  const { t, number, dateTime } = useI18n();
  const [page, setPage] = useState(0);
  const [historyPage, setHistoryPage] = useState(0);
  const balance = useLoad("/rewards/balance");
  const rewards = useLoad(`/rewards?size=12&page=${page}`);
  const redemptions = useLoad(`/reward-redemptions?size=10&sort=requestedAt,desc&page=${historyPage}`);
  const action = useAction();
  const [requested, setRequested] = useState(false);

  async function redeem(id) {
    setRequested(false);
    setRequested(await action.run(() => post(`/rewards/${id}/redemptions`)));
    balance.reload();
    rewards.reload();
    redemptions.reload();
  }

  const available = balance.data?.availablePoints ?? 0;
  return (
    <>
      <PageHeading eyebrow={t("rewards.eyebrow")} title={t("rewards.title")} description={t("rewards.description")}
        action={<BackLink to="/">{t("nav.home")}</BackLink>} />
      {requested && <Success>{t("rewards.requested")}</Success>}
      <ErrorNote error={action.error}>{action.error?.status === 409 ? t("rewards.unavailableError") : null}</ErrorNote>
      {balance.data ? (
        <section className="rewards-balance">
          <span className="metric-icon" aria-hidden="true"><Star /></span>
          <div>
            <p>{t("rewards.availablePoints")}</p>
            <strong>{number(available)}</strong>
            <small>
              {t("rewards.earnedPoints")}: {number(balance.data.earnedPoints)} · {t("rewards.committedPoints")}: {number(balance.data.committedPoints)}
            </small>
          </div>
        </section>
      ) : <LoadState load={balance} />}

      <h2 className="list-heading">{t("rewards.catalogue")}</h2>
      {!rewards.data && <LoadState load={rewards} />}
      {rewards.data?.totalElements === 0 && (
        <EmptyState icon={<Gift />} title={t("rewards.emptyTitle")} copy={t("rewards.emptyCopy")} />
      )}
      {rewards.data && (
        <>
          <section className="product-grid">
            {rewards.data.content.map((reward) => (
              <article className="product-card reward-card" key={reward.id}>
                <div className="product-top">
                  <span className="product-icon" aria-hidden="true">{reward.category === "TOOLS" ? <Wrench /> : <ShoppingBag />}</span>
                  <span className="stock-badge in-stock">{t(reward.category === "TOOLS" ? "rewards.tools" : "rewards.merchandise")}</span>
                </div>
                <p className="product-sku">{number(reward.pointsCost)} {t("rewards.points")}</p>
                <h2>{reward.name}</h2>
                <p className="reward-description">{reward.description}</p>
                <p className="stock-count">{t("rewards.stock")}: <strong>{reward.stockQuantity}</strong></p>
                <div className="reward-action">
                  <button className="primary-link" type="button" disabled={action.busy || !balance.data || available < reward.pointsCost}
                    onClick={() => redeem(reward.id)}>{t("rewards.redeem")}</button>
                  {balance.data && available < reward.pointsCost && <small className="reward-shortfall">{t("rewards.morePoints")}</small>}
                </div>
              </article>
            ))}
          </section>
          <Pager page={page} totalPages={rewards.data.totalPages} onChange={setPage} />
        </>
      )}

      <section className="reward-history">
        <h2>{t("rewards.history")}</h2>
        {!redemptions.data && <LoadState load={redemptions} />}
        {redemptions.data?.totalElements === 0 && <p className="reward-description">{t("rewards.historyEmpty")}</p>}
        {redemptions.data?.totalElements > 0 && (
          <>
            <Table head={[t("rewards.reward"), t("sales.points"), t("admin.status"), t("rewards.requestedAt")]}>
              {redemptions.data.content.map((redemption) => (
                <tr key={redemption.id}>
                  <td>{redemption.rewardName}</td>
                  <td>{number(redemption.pointsSpent)}</td>
                  <td>{t(`rewards.status.${redemption.status.toLowerCase()}`)}</td>
                  <td>{dateTime(redemption.requestedAt)}</td>
                </tr>
              ))}
            </Table>
            <Pager page={historyPage} totalPages={redemptions.data.totalPages} onChange={setHistoryPage} />
          </>
        )}
      </section>
    </>
  );
}
