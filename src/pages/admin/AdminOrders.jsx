import { useState } from "react";
import { patch } from "../../api.js";
import OrderCard from "../../components/OrderCard.jsx";
import { BackLink, EmptyState, ErrorNote, LoadState, PageHeading, Pager } from "../../components/ui.jsx";
import { useI18n } from "../../i18n.jsx";
import useAction from "../../useAction.js";
import useLoad from "../../useLoad.js";
import { Package } from "lucide-react";

const nextStatus = { PENDING: ["SHIPPED", "admin.markShipped"], SHIPPED: ["DELIVERED", "admin.markDelivered"] };

export default function AdminOrders() {
  const { t } = useI18n();
  const [page, setPage] = useState(0);
  const orders = useLoad(`/admin/orders?size=10&sort=createdAt,desc&page=${page}`);
  const action = useAction();

  async function advance(id, status) {
    await action.run(() => patch(`/admin/orders/${id}/status`, { status }));
    orders.reload();
  }

  return (
    <>
      <PageHeading eyebrow={t("admin.eyebrow")} title={t("admin.orders")} description={t("admin.ordersDescription")}
        action={<BackLink to="/admin/inventory">{t("admin.inventory")}</BackLink>} />
      <ErrorNote error={action.error} />
      {!orders.data && <LoadState load={orders} />}
      {orders.data?.totalElements === 0 && (
        <EmptyState icon={<Package />} title={t("admin.ordersEmpty")} copy={t("admin.ordersEmptyCopy")} />
      )}
      {orders.data && (
        <>
          <section className="orders-list">
            {orders.data.content.map((order) => (
              <OrderCard key={order.id} order={order} showShop>
                {nextStatus[order.status] && (
                  <div className="status-action">
                    <button className="secondary-link" type="button" disabled={action.busy}
                      onClick={() => advance(order.id, nextStatus[order.status][0])}>
                      {t(nextStatus[order.status][1])}
                    </button>
                  </div>
                )}
              </OrderCard>
            ))}
          </section>
          <Pager page={page} totalPages={orders.data.totalPages} onChange={setPage} />
        </>
      )}
    </>
  );
}
