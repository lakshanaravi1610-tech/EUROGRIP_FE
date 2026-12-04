import { Eyebrow, LoadState, Metric, Success, Table } from "../components/ui.jsx";
import { useI18n } from "../i18n.jsx";
import { Link } from "../router.jsx";
import useLoad from "../useLoad.js";
import { Activity, Crown, Handshake, ReceiptText, Repeat, Star, Store, TrendingUp } from "lucide-react";

const tools = {
  MECHANIC: [
    ["/sales", "sales.logSale"], ["/customers", "customers.title"], ["/orders", "order.history"], ["/catalogue", "catalogue.open"],
    ["/leaderboard", "leaderboard.title"], ["/shop", "shopProfile.title"], ["/rewards", "rewards.title"],
    ["/subscription", "subscription.title"], ["/referrals", "referral.title"], ["/vault", "vault.title"],
  ],
  ADMIN: [
    ["/admin/analytics", "analytics.title"], ["/admin/inventory", "admin.inventory"],
    ["/admin/orders", "admin.orders"], ["/admin/subscriptions", "admin.subscriptions"],
    ["/admin/rewards", "admin.rewards"], ["/admin/redemptions", "admin.rewardRequests"],
    ["/admin/economics", "admin.economics"], ["/leaderboard", "leaderboard.title"],
  ],
};

function ShopSummary() {
  const { t, money, number } = useI18n();
  const load = useLoad("/sales/summary");
  const summary = load.data;
  if (!summary) return <LoadState load={load} />;
  return (
    <section className="metric-grid">
      <Metric icon={<ReceiptText />} label={t("dashboard.unitsSold")} value={number(summary.tyresSold)}
        note={`${number(summary.salesEntries)} ${t("dashboard.salesEntries")}`} />
      <Metric icon={<TrendingUp />} label={t("dashboard.profit")} value={money(summary.totalProfit)} note={t("dashboard.profitNote")} />
      <Metric icon={<Star />} label={t("dashboard.points")} value={number(summary.pointsEarned)} note={t("dashboard.pointsNote")} />
    </section>
  );
}

function CompanySummary() {
  const { t, money, number, date } = useI18n();
  const load = useLoad("/admin/analytics");
  const report = load.data;
  if (!report) return <LoadState load={load} />;
  return (
    <>
      <section className="metric-grid">
        <Metric icon={<Store />} label={t("analytics.totalShops")} value={number(report.totalShops)} />
        <Metric icon={<Activity />} label={t("analytics.activeShops")} value={number(report.activeShops)} note={t("analytics.activeDefinition")} />
        <Metric icon={<Crown />} label={t("analytics.premiumShops")} value={number(report.activePremiumShops)} />
        <Metric icon={<Repeat />} label={t("analytics.repeatShops")} value={number(report.repeatOrderShops)} />
        <Metric icon={<Handshake />} label={t("analytics.recommendations")} value={number(report.verifiedRecommendations)} />
        <Metric icon={<ReceiptText />} label={t("analytics.unitsLast30")} value={number(report.tyreUnitsLast30Days)} />
      </section>
      <p className="sales-note centred">{t("analytics.period")} <strong>{date(report.periodStart)}</strong></p>
      <section className="sales-entry">
        <h2>{t("analytics.salesByRegion")}</h2>
        <Table head={[t("analytics.region"), t("analytics.tyreUnits"), t("sales.profit")]}>
          {report.salesByRegion.map((region) => (
            <tr key={region.region}>
              <td>{region.region}</td><td>{number(region.tyreUnits)}</td><td>{money(region.profit)}</td>
            </tr>
          ))}
          {!report.salesByRegion.length && <tr><td colSpan="3">{t("analytics.noRegionSales")}</td></tr>}
        </Table>
      </section>
      <section className="sales-entry">
        <h2>{t("analytics.topTyres")}</h2>
        <Table head={[t("admin.model"), t("admin.size"), t("analytics.tyreUnits")]}>
          {report.topTyres.map((tyre) => (
            <tr key={`${tyre.model} ${tyre.tyreSize}`}>
              <td>{tyre.model}</td><td>{tyre.tyreSize}</td><td>{number(tyre.tyreUnits)}</td>
            </tr>
          ))}
          {!report.topTyres.length && <tr><td colSpan="3">{t("analytics.noTopTyres")}</td></tr>}
        </Table>
      </section>
    </>
  );
}

export default function Dashboard({ user }) {
  const { t } = useI18n();
  const referral = {
    credited: <Success>{t("referral.credited")}</Success>,
    notRecorded: <p className="form-error" role="status">{t("referral.notRecorded")}</p>,
    error: <p className="form-error" role="status">{t("referral.recordError")}</p>,
  }[user.referralResult];
  return (
    <>
      <section className="welcome-card">
        <span className="welcome-icon" aria-hidden="true"><Store /></span>
        <div>
          <Eyebrow>{t("dashboard.ready")}</Eyebrow>
          <h1 className="auth-title">{t("dashboard.title")}</h1>
          <p className="dashboard-copy">{t("dashboard.signedIn")} <strong>{user.phoneNumber}</strong></p>
          <span className="role-badge">{t(user.role === "ADMIN" ? "auth.adminEntry" : "auth.mechanicEntry")}</span>
        </div>
      </section>
      {referral}
      {user.role === "MECHANIC" ? <ShopSummary /> : <CompanySummary />}
      <section className="dashboard-tools">
        {tools[user.role].map(([path, label], index) => (
          <Link key={path} className={index === 0 ? "primary-link" : "secondary-link"} to={path}>{t(label)}</Link>
        ))}
      </section>
    </>
  );
}
