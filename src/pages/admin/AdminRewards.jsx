import { useState } from "react";
import { EmptyState, LoadState, PageHeading, Pager, Table } from "../../components/ui.jsx";
import { useI18n } from "../../i18n.jsx";
import { Link } from "../../router.jsx";
import useLoad from "../../useLoad.js";
import { Gift } from "lucide-react";

export default function AdminRewards() {
  const { t, number } = useI18n();
  const [page, setPage] = useState(0);
  const rewards = useLoad(`/admin/rewards?size=20&sort=name&sort=id&page=${page}`);
  const add = <Link className="primary-link" to="/admin/rewards/new">{t("admin.addReward")}</Link>;
  return (
    <>
      <PageHeading eyebrow={t("admin.eyebrow")} title={t("admin.rewards")} description={t("admin.rewardsDescription")}
        action={
          <div className="catalogue-actions">
            <Link className="secondary-link" to="/admin/redemptions">{t("admin.rewardRequests")}</Link>
            {add}
          </div>
        } />
      {!rewards.data && <LoadState load={rewards} />}
      {rewards.data?.totalElements === 0 && (
        <EmptyState icon={<Gift />} title={t("admin.rewardsEmpty")} copy={t("admin.rewardsEmptyCopy")}>{add}</EmptyState>
      )}
      {rewards.data?.totalElements > 0 && (
        <>
          <Table head={[t("rewards.reward"), t("rewards.category"), t("sales.points"), t("rewards.stock"), t("admin.status"), t("admin.actions")]}>
            {rewards.data.content.map((reward) => (
              <tr key={reward.id}>
                <td>{reward.name}</td>
                <td>{t(reward.category === "TOOLS" ? "rewards.tools" : "rewards.merchandise")}</td>
                <td>{number(reward.pointsCost)}</td>
                <td>{number(reward.stockQuantity)}</td>
                <td>{t(reward.active ? "admin.active" : "admin.inactive")}</td>
                <td><Link className="table-action" to={`/admin/rewards/${reward.id}`}>{t("admin.edit")}</Link></td>
              </tr>
            ))}
          </Table>
          <Pager page={page} totalPages={rewards.data.totalPages} onChange={setPage} />
        </>
      )}
    </>
  );
}
