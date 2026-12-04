import { SearchBox, useTyrePages } from "../components/TyreSearch.jsx";
import { EmptyState, LoadState, PageHeading, Pager } from "../components/ui.jsx";
import { useI18n } from "../i18n.jsx";
import { useCatalogue } from "../offline/catalogue.js";
import { Link } from "../router.jsx";
import { Search } from "lucide-react";
import TyreIcon from "../components/TyreIcon.jsx";

export default function Catalogue({ user }) {
  const { t, money, number } = useI18n();
  const catalogue = useCatalogue(user.id);
  const pages = useTyrePages(catalogue.tyres);
  return (
    <>
      <PageHeading eyebrow={t("catalogue.eyebrow")} title={t("catalogue.title")} description={t("catalogue.description")}
        action={
          <div className="catalogue-actions">
            <Link className="secondary-link" to="/orders">{t("order.history")}</Link>
            <Link className="primary-link" to="/orders/new">{t("order.start")}</Link>
          </div>
        } />
      {catalogue.offline && <p className="notice" role="status">{t("offline.cached")}</p>}
      <SearchBox value={pages.search} onChange={pages.setSearch} />
      {!catalogue.tyres ? <LoadState load={{ ...catalogue, data: catalogue.tyres }} /> : (
        <>
          <p className="results-count">{number(pages.total)} {t("catalogue.results")}</p>
          <section className="product-grid">
            {pages.shown.map((tyre) => (
              <article className="product-card" key={tyre.id}>
                <div className="product-top">
                  <span className="product-icon" aria-hidden="true"><TyreIcon /></span>
                  <span className={`stock-badge ${tyre.stockQuantity > 0 ? "in-stock" : "out-of-stock"}`}>
                    {t(tyre.stockQuantity > 0 ? "catalogue.inStock" : "catalogue.outOfStock")}
                  </span>
                </div>
                <p className="product-sku">{tyre.sku}</p>
                <h2>{tyre.model}</h2>
                <p className="product-size">{t("catalogue.size")} <strong>{tyre.tyreSize}</strong></p>
                <p className="product-price">{money(tyre.price)}</p>
                <p className="stock-count">{t("catalogue.stock")}: <strong>{tyre.stockQuantity}</strong></p>
              </article>
            ))}
          </section>
          {pages.total === 0 && <EmptyState icon={<Search />} title={t("catalogue.emptyTitle")} copy={t("catalogue.emptyCopy")} />}
          <Pager page={pages.page} totalPages={pages.totalPages} onChange={pages.setPage} />
        </>
      )}
    </>
  );
}
