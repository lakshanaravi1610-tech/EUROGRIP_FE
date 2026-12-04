import { useState } from "react";
import { SearchBox, useTyrePages } from "../components/TyreSearch.jsx";
import { BackLink, EmptyState, ErrorNote, LoadState, PageHeading, Pager, Success } from "../components/ui.jsx";
import { useI18n } from "../i18n.jsx";
import { useCatalogue } from "../offline/catalogue.js";
import { submitOrQueue } from "../offline/queue.js";
import { Link, navigate } from "../router.jsx";
import useLoad from "../useLoad.js";
import { Search } from "lucide-react";
import TyreIcon from "../components/TyreIcon.jsx";

export default function OrderForm({ user }) {
  const { t, has, money, number, errorText } = useI18n();
  const catalogue = useCatalogue(user.id);
  const subscription = useLoad("/subscription");
  const pages = useTyrePages(catalogue.tyres);
  // Kept by tyre id, so choices survive searching and changing page.
  const [quantities, setQuantities] = useState({});
  const [result, setResult] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  const chosen = Object.entries(quantities)
    .map(([productId, quantity]) => ({ productId, quantity: Number(quantity) }))
    .filter((item) => item.quantity !== 0);
  const units = chosen.reduce((sum, item) => sum + item.quantity, 0);

  async function submit(event) {
    event.preventDefault();
    setResult("");
    setError("");
    if (!chosen.length) return setError(t("order.chooseFirst"));
    if (chosen.length > 20) return setError(t("order.tooMany"));
    if (chosen.some((item) => !Number.isInteger(item.quantity) || item.quantity < 1 || item.quantity > 100)) {
      return setError(t("order.invalidError"));
    }
    setBusy(true);
    try {
      const state = await submitOrQueue({
        endpoint: "/orders",
        ownerId: user.id,
        description: `${t("offline.orderKind")} · ${units}`,
        fields: { items: chosen },
      });
      if (state === "sent") return navigate("/orders?placed=true");
      setQuantities({});
      setResult(t(state === "queued" ? "offline.status.queued" : "offline.authNeeded"));
    } catch (failure) {
      if (failure.status === 409) {
        setError(t("order.stockError"));
        catalogue.reload();
      } else {
        setError(failure.codes?.length && failure.codes.every(has) ? errorText(failure) : t("order.invalidError"));
      }
    } finally {
      setBusy(false);
    }
  }

  const discount = subscription.data;
  return (
    <>
      <PageHeading eyebrow={t("order.eyebrow")} title={t("order.checkout")} description={t("order.instructions")}
        action={<BackLink to="/catalogue">{t("nav.catalogue")}</BackLink>}>
        {discount && (
          <p className="subscription-note">
            {discount.status === "ACTIVE"
              ? <>{t("order.premiumDiscount")} <strong>{number(discount.discountPercent)}%</strong></>
              : <Link to="/subscription">{t("subscription.view")}</Link>}
          </p>
        )}
      </PageHeading>
      {catalogue.offline && <p className="notice" role="status">{t("offline.cached")}</p>}
      <Success>{result}</Success>
      {!catalogue.tyres ? <LoadState load={{ ...catalogue, data: catalogue.tyres }} /> : (
        <form className="checkout-form" onSubmit={submit} noValidate>
          <SearchBox value={pages.search} onChange={pages.setSearch} />
          <div className="order-product-list">
            {pages.shown.map((tyre) => (
              <article className="order-product" key={tyre.id}>
                <div className="order-product-copy">
                  <span className="product-icon" aria-hidden="true"><TyreIcon /></span>
                  <div>
                    <h2>{tyre.model}</h2>
                    <p>{tyre.sku} · {tyre.tyreSize}</p>
                    <strong>{money(tyre.price)}</strong>
                    <small>{t("catalogue.stock")}: {tyre.stockQuantity}</small>
                  </div>
                </div>
                <label className="quantity-control">
                  <span>{t("order.quantity")}</span>
                  <input type="number" min="0" max="100" step="1" inputMode="numeric" placeholder="0"
                    value={quantities[tyre.id] ?? ""}
                    onChange={(event) => setQuantities({ ...quantities, [tyre.id]: event.target.value })} />
                </label>
              </article>
            ))}
          </div>
          {pages.total === 0 && <EmptyState icon={<Search />} title={t("catalogue.emptyTitle")} copy={t("catalogue.emptyCopy")} />}
          <p className="checkout-note">{t("order.zeroNote")}</p>
          <Pager page={pages.page} totalPages={pages.totalPages} onChange={pages.setPage} />
          <ErrorNote>{error}</ErrorNote>
          <div className="checkout-actions">
            <BackLink to="/orders">{t("order.history")}</BackLink>
            <span className="selected-count">{t("order.selected")}: {chosen.length} · {t("order.quantity")}: {units}</span>
            <button className="primary-link form-submit" type="submit" disabled={busy}>{t("order.submit")}</button>
          </div>
        </form>
      )}
    </>
  );
}
