import { useI18n } from "../i18n.jsx";

export function OrderStatus({ status }) {
  const { t } = useI18n();
  return (
    <span className={`order-status status-${status.toLowerCase()}`}>
      {t(`order.status.${status.toLowerCase()}`)}
    </span>
  );
}

export default function OrderCard({ order, showShop, children }) {
  const { t, money, dateTime } = useI18n();
  return (
    <article className="order-card">
      <div className="order-card-heading">
        <div>
          <p className="product-sku">{order.id}</p>
          {showShop && <p className="order-owner">{t("order.shopPhone")}: <strong>{order.phoneNumber}</strong></p>}
          <time className="order-date" dateTime={order.createdAt}>{dateTime(order.createdAt)}</time>
        </div>
        <OrderStatus status={order.status} />
      </div>
      <ul className="order-lines">
        {order.items.map((item) => (
          <li key={item.productId}>
            <span><strong>{item.model}</strong> · {item.tyreSize} × {item.quantity}</span>
            <span>{money(item.lineTotal)}</span>
          </li>
        ))}
      </ul>
      {Number(order.discountAmount) > 0 && (
        <div className="order-breakdown">
          <div><span>{t("order.subtotal")}</span><strong>{money(order.subtotal)}</strong></div>
          <div><span>{t("order.discount")}</span><strong>−{money(order.discountAmount)}</strong></div>
        </div>
      )}
      <div className="order-total"><span>{t("order.total")}</span><strong>{money(order.total)}</strong></div>
      {children}
    </article>
  );
}
