import { useState } from "react";
import { Users } from "lucide-react";
import { BackLink, EmptyState, LoadState, PageHeading, Table } from "../components/ui.jsx";
import { useI18n } from "../i18n.jsx";
import { Link } from "../router.jsx";
import useLoad from "../useLoad.js";

const plain = (text) => text.toLocaleLowerCase().replace(/[\s-]/g, "");

export default function Customers() {
  const { t, money, number, date } = useI18n();
  const load = useLoad("/customers");
  const [search, setSearch] = useState("");
  const [dueOnly, setDueOnly] = useState(false);
  const customers = load.data ?? [];
  const wanted = plain(search);
  const shown = customers.filter((customer) => (!dueOnly || customer.checkDue)
    && [customer.name ?? "", customer.phone ?? "", ...customer.vehicleNumbers].some((text) => plain(text).includes(wanted)));
  const repeat = customers.filter((customer) => customer.visits > 1).length;
  const due = customers.filter((customer) => customer.checkDue).length;

  return (
    <>
      <PageHeading eyebrow={t("customers.eyebrow")} title={t("customers.title")} description={t("customers.description")}
        action={<BackLink to="/">{t("nav.home")}</BackLink>} />
      {!load.data && <LoadState load={load} />}
      {load.data && !customers.length && (
        <EmptyState icon={<Users />} title={t("customers.emptyTitle")} copy={t("customers.emptyCopy")}>
          <Link className="primary-link" to="/sales">{t("sales.logSale")}</Link>
        </EmptyState>
      )}
      {customers.length > 0 && (
        <>
          <section className="sales-summary">
            <article className="summary-chip"><span>{t("customers.total")}</span><strong>{number(customers.length)}</strong></article>
            <article className="summary-chip"><span>{t("customers.repeat")}</span><strong>{number(repeat)}</strong></article>
            <article className="summary-chip"><span>{t("customers.due")}</span><strong>{number(due)}</strong></article>
          </section>
          <div className="search-form" role="search">
            <input type="search" aria-label={t("customers.search")} placeholder={t("customers.search")}
              value={search} onChange={(event) => setSearch(event.target.value)} />
          </div>
          <label className="checkbox-field customer-filter">
            <input type="checkbox" checked={dueOnly} onChange={(event) => setDueOnly(event.target.checked)} />
            {t("customers.due")}
          </label>
          <p className="sales-note">{t("customers.dueRule")}</p>
          {!shown.length && <p className="notice" role="status">{t("customers.noMatch")}</p>}
          {shown.map((customer) => (
            <article className="sales-entry customer-card" key={customer.phone ?? customer.vehicleNumbers[0]}>
              <div className="customer-heading">
                <h2>{customer.name ?? t("customers.unnamed")}</h2>
                <div className="customer-badges">
                  {customer.visits > 1 && <span className="role-badge">{t("customers.repeatBadge")}</span>}
                  {customer.checkDue && <span className="order-status status-pending">{t("customers.dueBadge")}</span>}
                </div>
              </div>
              <p className="customer-contact">
                {customer.phone && <a href={`tel:${customer.phone}`}>{customer.phone}</a>}
                {customer.vehicleNumbers.map((vehicle) => <span key={vehicle}>{vehicle}</span>)}
              </p>
              <p className="sales-note">
                {t("customers.visits")}: <strong>{number(customer.visits)}</strong> · {t("customers.tyres")}: <strong>{number(customer.tyres)}</strong> · {t("customers.lastPurchase")}: <strong>{date(customer.lastSoldAt)}</strong>
              </p>
              <Table head={[t("sales.date"), t("admin.model"), t("sales.quantity"), t("sales.sellingPrice")]}>
                {customer.purchases.map((sale) => (
                  <tr key={sale.id}>
                    <td>{date(sale.soldAt)}</td>
                    <td><strong>{sale.model}</strong><small className="table-subtext">{sale.tyreSize}</small></td>
                    <td>{sale.quantity}</td>
                    <td>{money(sale.sellingPrice)}</td>
                  </tr>
                ))}
              </Table>
            </article>
          ))}
        </>
      )}
    </>
  );
}
