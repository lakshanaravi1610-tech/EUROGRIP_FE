import { useState } from "react";
import { put } from "../../api.js";
import { GroupedBarChart } from "../../components/Charts.jsx";
import { BackLink, ErrorNote, Field, LoadState, PageHeading, Success, Table } from "../../components/ui.jsx";
import { useI18n } from "../../i18n.jsx";
import useAction from "../../useAction.js";
import useLoad from "../../useLoad.js";

const spendFields = {
  discounts: "subscriptionDiscountSpend",
  rewards: "rewardsSpend",
  hosting: "hostingSpend",
  activation: "fieldActivationSpend",
};

const inputsFrom = (report) => ({
  businessUnitRevenue: report.businessUnitRevenue,
  budgetPercent: report.budgetPercent,
  ...Object.fromEntries(report.allocations.map((allocation) => [spendFields[allocation.category], allocation.actualSpend])),
});

function Planner({ initial }) {
  const { t, money, number } = useI18n();
  const [report, setReport] = useState(initial);
  const [form, setForm] = useState(() => inputsFrom(initial));
  const [saved, setSaved] = useState(false);
  const action = useAction();

  async function submit(event) {
    event.preventDefault();
    setSaved(false);
    setSaved(await action.run(async () => {
      const next = await put("/admin/economics", form);
      setReport(next);
      setForm(inputsFrom(next));
    }));
  }

  const input = (name, label, attributes) => (
    <Field id={name} label={t(label)}>
      <input id={name} type="number" step="0.01" required value={form[name]} {...attributes}
        onChange={(event) => { setForm({ ...form, [name]: event.target.value }); setSaved(false); }} />
    </Field>
  );

  return (
    <>
      <p className="economics-note">{t("economics.baseline")}</p>
      <section className="economics-summary">
        <article className="summary-chip"><span>{t("economics.totalBudget")}</span><strong>{money(report.totalBudget)}</strong></article>
        <article className="summary-chip"><span>{t("economics.totalSpent")}</span><strong>{money(report.totalSpent)}</strong></article>
        <article className={`summary-chip${Number(report.remainingBudget) < 0 ? " over-budget" : ""}`}>
          <span>{t("economics.remaining")}</span><strong>{money(report.remainingBudget)}</strong>
        </article>
      </section>

      <section className="economics-panel">
        <h2>{t("economics.inputs")}</h2>
        <form className="economics-form" onSubmit={submit}>
          {input("businessUnitRevenue", "economics.revenue", { min: "0" })}
          {input("budgetPercent", "economics.budgetPercent", { min: "1.50", max: "2.00" })}
          {input("subscriptionDiscountSpend", "economics.discounts", { min: "0" })}
          {input("rewardsSpend", "economics.rewards", { min: "0" })}
          {input("hostingSpend", "economics.hosting", { min: "0" })}
          {input("fieldActivationSpend", "economics.activation", { min: "0" })}
          <div className="form-actions economics-actions">
            <button className="primary-link form-submit" type="submit" disabled={action.busy}>{t("economics.save")}</button>
          </div>
        </form>
        {saved && <Success>{t("economics.saved")}</Success>}
        <ErrorNote error={action.error} />
      </section>

      <section className="economics-panel">
        <h2>{t("economics.chartTitle")}</h2>
        <p className="economics-note">
          {report.utilizationPercent === null
            ? t("economics.noBudget")
            : <>{t("economics.utilization")}: <strong>{number(report.utilizationPercent)}%</strong></>}
        </p>
        <GroupedBarChart label={t("economics.chartTitle")}
          series={[t("economics.planned"), t("economics.actual")]}
          categories={report.allocations.map((allocation) => ({
            key: allocation.category,
            label: t(`economics.${allocation.category}`),
            values: [allocation.plannedAmount, allocation.actualSpend].map((value) => ({ value, display: money(value) })),
          }))} />
        <Table head={[t("economics.category"), t("economics.planned"), t("economics.actual")]}>
          {report.allocations.map((allocation) => (
            <tr key={allocation.category}>
              <td>{t(`economics.${allocation.category}`)}</td>
              <td>{money(allocation.plannedAmount)}</td>
              <td>{money(allocation.actualSpend)}</td>
            </tr>
          ))}
        </Table>
      </section>
    </>
  );
}

export default function Economics() {
  const { t } = useI18n();
  const report = useLoad("/admin/economics");
  return (
    <>
      <PageHeading eyebrow={t("admin.eyebrow")} title={t("economics.title")} description={t("economics.description")}
        action={<BackLink to="/">{t("nav.home")}</BackLink>} />
      {report.data ? <Planner initial={report.data} /> : <LoadState load={report} />}
    </>
  );
}
