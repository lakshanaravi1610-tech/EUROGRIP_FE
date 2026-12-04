import { BarChart } from "../../components/Charts.jsx";
import { BackLink, LoadState, Metric, PageHeading, Table } from "../../components/ui.jsx";
import { useI18n } from "../../i18n.jsx";
import useLoad from "../../useLoad.js";
import { Activity, Crown, Handshake, ReceiptText, Repeat, Store } from "lucide-react";

function Report({ report }) {
  const { t, money, number, date } = useI18n();
  const campaign = report.campaignEffectiveness;
  const windows = [["before", "analytics.before"], ["after", "analytics.after"]];
  return (
    <>
      <p className="economics-note">{t("analytics.period")} <strong>{date(report.periodStart)}</strong></p>
      <section className="metric-grid wide">
        <Metric icon={<Store />} label={t("analytics.totalShops")} value={number(report.totalShops)} />
        <Metric icon={<Activity />} label={t("analytics.activeShops")} value={number(report.activeShops)} note={t("analytics.activeDefinition")} />
        <Metric icon={<Crown />} label={t("analytics.premiumShops")} value={number(report.activePremiumShops)} />
        <Metric icon={<Repeat />} label={t("analytics.repeatShops")} value={number(report.repeatOrderShops)} note={t("analytics.repeatDefinition")} />
        <Metric icon={<Handshake />} label={t("analytics.recommendations")} value={number(report.verifiedRecommendations)} note={t("analytics.recommendationDefinition")} />
        <Metric icon={<ReceiptText />} label={t("analytics.unitsLast30")} value={number(report.tyreUnitsLast30Days)} />
      </section>

      <section className="sales-entry">
        <h2>{t("analytics.salesByRegion")}</h2>
        {report.salesByRegion.length > 0 && (
          <BarChart title={t("analytics.tyreUnits")} rows={report.salesByRegion.map((region) => ({
            key: region.region,
            label: region.region,
            value: region.tyreUnits,
            display: number(region.tyreUnits),
            detail: `${region.region} · ${t("sales.profit")} ${money(region.profit)}`,
          }))} />
        )}
        <Table head={[t("analytics.region"), t("analytics.tyreUnits"), t("sales.profit")]}>
          {report.salesByRegion.map((region) => (
            <tr key={region.region}><td>{region.region}</td><td>{number(region.tyreUnits)}</td><td>{money(region.profit)}</td></tr>
          ))}
          {!report.salesByRegion.length && <tr><td colSpan="3">{t("analytics.noRegionSales")}</td></tr>}
        </Table>
      </section>

      <section className="sales-entry">
        <h2>{t("analytics.topTyres")}</h2>
        {report.topTyres.length > 0 && (
          <BarChart title={t("analytics.tyreUnits")} rows={report.topTyres.map((tyre) => ({
            key: `${tyre.model} ${tyre.tyreSize}`,
            label: `${tyre.model} · ${tyre.tyreSize}`,
            value: tyre.tyreUnits,
            display: number(tyre.tyreUnits),
          }))} />
        )}
        <Table head={[t("admin.model"), t("admin.size"), t("analytics.tyreUnits")]}>
          {report.topTyres.map((tyre) => (
            <tr key={`${tyre.model} ${tyre.tyreSize}`}><td>{tyre.model}</td><td>{tyre.tyreSize}</td><td>{number(tyre.tyreUnits)}</td></tr>
          ))}
          {!report.topTyres.length && <tr><td colSpan="3">{t("analytics.noTopTyres")}</td></tr>}
        </Table>
      </section>

      <section className="sales-entry">
        <h2>{t("analytics.campaignTitle")}</h2>
        <p className="sales-note">
          {t("analytics.campaignDefinition")} {t("analytics.eligibleShops")}: <strong>{number(campaign.eligibleShops)}</strong>
        </p>
        {/* Units and rupees have different scales, so each has its own chart. */}
        <div className="chart-pair">
          <BarChart title={t("analytics.tyreUnits")} rows={windows.map(([key, label]) => {
            const value = key === "before" ? campaign.unitsBeforeJoining : campaign.unitsAfterJoining;
            return { key, label: t(label), value, display: number(value) };
          })} />
          <BarChart title={t("sales.profit")} rows={windows.map(([key, label]) => {
            const value = key === "before" ? campaign.profitBeforeJoining : campaign.profitAfterJoining;
            return { key, label: t(label), value, display: money(value) };
          })} />
        </div>
        <Table head={[t("analytics.measure"), t("analytics.before"), t("analytics.after")]}>
          <tr><td>{t("analytics.tyreUnits")}</td><td>{number(campaign.unitsBeforeJoining)}</td><td>{number(campaign.unitsAfterJoining)}</td></tr>
          <tr><td>{t("sales.profit")}</td><td>{money(campaign.profitBeforeJoining)}</td><td>{money(campaign.profitAfterJoining)}</td></tr>
        </Table>
      </section>
    </>
  );
}

export default function Analytics() {
  const { t } = useI18n();
  const report = useLoad("/admin/analytics");
  return (
    <>
      <PageHeading eyebrow={t("admin.eyebrow")} title={t("analytics.title")} description={t("analytics.description")}
        action={<BackLink to="/">{t("nav.home")}</BackLink>} />
      {report.data ? <Report report={report.data} /> : <LoadState load={report} />}
    </>
  );
}
