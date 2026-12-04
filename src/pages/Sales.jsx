import { useEffect, useState } from "react";
import { BackLink, EmptyState, ErrorNote, Field, LoadState, PageHeading, Pager, Success, Table } from "../components/ui.jsx";
import { useI18n } from "../i18n.jsx";
import { useCatalogue } from "../offline/catalogue.js";
import { submitOrQueue } from "../offline/queue.js";
import useLoad from "../useLoad.js";
import { ReceiptText } from "lucide-react";

const today = () => new Date().toLocaleDateString("en-CA");
const emptyForm = () => ({
  productId: "", soldAt: today(), quantity: "1", sellingPrice: "",
  customerName: "", customerPhone: "", vehicleNumber: "",
});

/* The server checks these too; checking here stops a mistake from being queued while offline. */
function customerProblem({ customerPhone, vehicleNumber }) {
  const phone = customerPhone.replace(/[\s()-]/g, "");
  const vehicle = vehicleNumber.replace(/[\s-]/g, "");
  if (phone && !/^(\+91)?[6-9]\d{9}$/.test(phone)) return "sales.customerPhoneInvalid";
  if (vehicle && !/^[A-Za-z0-9]{4,12}$/.test(vehicle)) return "sales.vehicleInvalid";
  return null;
}
const resultKey = { sent: "sales.saved", queued: "offline.status.queued", "auth-needed": "offline.authNeeded" };

export default function Sales({ user, syncCount }) {
  const { t, has, money, number, date, errorText } = useI18n();
  const [page, setPage] = useState(0);
  const catalogue = useCatalogue(user.id);
  const summary = useLoad("/sales/summary");
  const sales = useLoad(`/sales?size=20&sort=soldAt,desc&sort=createdAt,desc&page=${page}`);
  const [form, setForm] = useState(emptyForm);
  const [result, setResult] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const set = (key) => (event) => setForm({ ...form, [key]: event.target.value });
  const tyres = catalogue.tyres ?? [];

  const { reload: reloadSummary } = summary;
  const { reload: reloadSales } = sales;
  useEffect(() => {
    if (!syncCount) return;
    reloadSummary();
    reloadSales();
  }, [syncCount, reloadSummary, reloadSales]);

  async function submit(event) {
    event.preventDefault();
    setResult("");
    setError("");
    const problem = customerProblem(form);
    if (problem) {
      setError(t(problem));
      return;
    }
    setBusy(true);
    const tyre = tyres.find((item) => item.id === form.productId);
    try {
      const state = await submitOrQueue({
        endpoint: "/sales",
        ownerId: user.id,
        description: `${tyre.model} · ${tyre.tyreSize} × ${form.quantity}`,
        fields: {
          productId: form.productId, soldAt: form.soldAt,
          quantity: Number(form.quantity), sellingPrice: form.sellingPrice,
          customerName: form.customerName.trim() || null,
          customerPhone: form.customerPhone.trim() || null,
          vehicleNumber: form.vehicleNumber.trim() || null,
        },
      });
      setResult(t(resultKey[state]));
      setForm({ ...emptyForm(), soldAt: form.soldAt });
      if (state === "sent") {
        setPage(0);
        reloadSummary();
        reloadSales();
        catalogue.reload();
      }
    } catch (failure) {
      if (failure.status === 404) setError(t("sales.productUnavailable"));
      else if (has(failure.message)) setError(t(failure.message));
      else setError(failure.codes?.every(has) && failure.codes.length ? errorText(failure) : t("sales.invalid"));
    } finally {
      setBusy(false);
    }
  }

  return (
    <>
      <PageHeading eyebrow={t("sales.eyebrow")} title={t("sales.title")} description={t("sales.description")}
        action={<BackLink to="/">{t("nav.home")}</BackLink>} />
      <Success>{result}</Success>
      <ErrorNote>{error}</ErrorNote>
      {summary.data ? (
        <section className="sales-summary">
          <article className="summary-chip"><span>{t("dashboard.unitsSold")}</span><strong>{number(summary.data.tyresSold)}</strong></article>
          <article className="summary-chip"><span>{t("dashboard.profit")}</span><strong>{money(summary.data.totalProfit)}</strong></article>
          <article className="summary-chip"><span>{t("dashboard.points")}</span><strong>{number(summary.data.pointsEarned)}</strong></article>
        </section>
      ) : <LoadState load={summary} />}
      <section className="sales-entry">
        <h2>{t("sales.logSale")}</h2>
        <p className="sales-note">{t("sales.costNote")}</p>
        <p className="sales-note">{t("sales.pointsRule")}</p>
        {catalogue.offline && <p className="notice" role="status">{t("offline.cached")}</p>}
        {catalogue.error && <ErrorNote error={catalogue.error} />}
        <form className="sales-form" onSubmit={submit}>
          <Field id="productId" label={t("sales.product")}>
            <select id="productId" required value={form.productId} onChange={set("productId")}>
              <option value="">{t("sales.chooseTyre")}</option>
              {tyres.map((tyre) => (
                <option key={tyre.id} value={tyre.id}>{tyre.model} · {tyre.tyreSize} ({money(tyre.price)})</option>
              ))}
            </select>
          </Field>
          <Field id="soldAt" label={t("sales.date")}>
            <input id="soldAt" type="date" required max={today()} value={form.soldAt} onChange={set("soldAt")} />
          </Field>
          <Field id="quantity" label={t("sales.quantity")}>
            <input id="quantity" type="number" min="1" max="100" step="1" required value={form.quantity} onChange={set("quantity")} />
          </Field>
          <Field id="sellingPrice" label={t("sales.sellingPrice")}>
            <input id="sellingPrice" type="number" min="0.01" step="0.01" required value={form.sellingPrice} onChange={set("sellingPrice")} />
          </Field>
          <div className="form-section">
            <h3>{t("sales.customerHeading")}</h3>
            <p className="sales-note">{t("sales.customerNote")}</p>
          </div>
          <Field id="customerName" label={t("sales.customerName")}>
            <input id="customerName" maxLength="80" autoComplete="off" value={form.customerName} onChange={set("customerName")} />
          </Field>
          <Field id="customerPhone" label={t("sales.customerPhone")}>
            <input id="customerPhone" type="tel" inputMode="tel" maxLength="16" autoComplete="off" placeholder="98765 43210"
              value={form.customerPhone} onChange={set("customerPhone")} />
          </Field>
          <Field id="vehicleNumber" label={t("sales.vehicleNumber")}>
            <input id="vehicleNumber" maxLength="16" autoComplete="off" autoCapitalize="characters" placeholder="TN 09 AB 1234"
              value={form.vehicleNumber} onChange={set("vehicleNumber")} />
          </Field>
          <div className="sales-submit">
            {catalogue.tyres && !tyres.length && <p className="field-error">{t("sales.noProducts")}</p>}
            <button className="primary-link form-submit" type="submit" disabled={busy || !tyres.length}>{t("sales.save")}</button>
          </div>
        </form>
      </section>
      <section className="sales-history">
        <h2>{t("sales.history")}</h2>
        {!sales.data && <LoadState load={sales} />}
        {sales.data?.totalElements === 0 && <EmptyState icon={<ReceiptText />} title={t("sales.emptyTitle")} copy={t("sales.emptyCopy")} />}
        {sales.data?.totalElements > 0 && (
          <>
            <Table head={[t("sales.date"), t("admin.model"), t("sales.quantity"), t("sales.sellingPrice"), t("sales.profit"), t("sales.points"), t("sales.customer")]}>
              {sales.data.content.map((sale) => (
                <tr key={sale.id}>
                  <td>{date(sale.soldAt)}</td>
                  <td><strong>{sale.model}</strong><small className="table-subtext">{sale.tyreSize}</small></td>
                  <td>{sale.quantity}</td>
                  <td>{money(sale.sellingPrice)}</td>
                  <td>{money(sale.profit)}</td>
                  <td>{sale.pointsAwarded}</td>
                  <td>
                    {sale.customerName || sale.customerPhone || sale.vehicleNumber ? (
                      <>
                        <strong>{sale.customerName ?? t("customers.unnamed")}</strong>
                        <small className="table-subtext">{[sale.customerPhone, sale.vehicleNumber].filter(Boolean).join(" · ")}</small>
                      </>
                    ) : "—"}
                  </td>
                </tr>
              ))}
            </Table>
            <Pager page={page} totalPages={sales.data.totalPages} onChange={setPage} />
          </>
        )}
      </section>
    </>
  );
}
