import { useState } from "react";
import OrderCard from "../components/OrderCard.jsx";
import { EmptyState, LoadState, PageHeading, Pager, Success } from "../components/ui.jsx";
import { useI18n } from "../i18n.jsx";
import { Link } from "../router.jsx";
import useLoad from "../useLoad.js";
import { Package } from "lucide-react";

export default function Orders({ query }) {
  const { t } = useI18n();
  const [page, setPage] = useState(0);
  const orders = useLoad(`/orders?size=10&sort=createdAt,desc&page=${page}`);
  return (
    <>
      <PageHeading eyebrow={t("order.eyebrow")} title={t("order.history")} description={t("order.historyDescription")}
        action={<Link className="primary-link" to="/orders/new">{t("order.start")}</Link>} />
      {query.get("placed") && <Success>{t("order.placed")}</Success>}
      {!orders.data && <LoadState load={orders} />}
      {orders.data?.totalElements === 0 && (
        <EmptyState icon={<Package />} title={t("order.emptyTitle")} copy={t("order.emptyCopy")} />
      )}
      {orders.data && (
        <>
          <section className="orders-list">
            {orders.data.content.map((order) => <OrderCard key={order.id} order={order} />)}
          </section>
          <Pager page={page} totalPages={orders.data.totalPages} onChange={setPage} />
        </>
      )}
    </>
  );
}
