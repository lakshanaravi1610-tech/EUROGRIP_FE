import { useRef, useState } from "react";
import { download, post } from "../api.js";
import { OrderStatus } from "../components/OrderCard.jsx";
import { ErrorNote, Eyebrow, LoadState, Success, Table } from "../components/ui.jsx";
import VaultScene from "../components/VaultScene.jsx";
import { useI18n } from "../i18n.jsx";
import useAction from "../useAction.js";
import useLoad from "../useLoad.js";

const maxBytes = 5 * 1024 * 1024;
const tabKeys = ["sales", "orders", "documents"];

function uploadErrorKey(error) {
  if (error.status === 0) return "vault.uploadNetworkError";
  if (error.message === "vault.uploadReadFailed") return error.message;
  if (error.status === 401 || error.status === 403) return "vault.authRequired";
  if (error.status === 413) return "vault.uploadTooLarge";
  if (error.status === 415) return "vault.uploadType";
  if (error.status === 503) return "vault.storageUnavailable";
  return error.status >= 500 ? "vault.storageFailed" : "vault.uploadInvalid";
}

function Documents({ documents }) {
  const { t, number, dateTime } = useI18n();
  const storage = useLoad("/vault/status");
  const upload = useAction();
  const fetching = useAction();
  const input = useRef(null);
  const [problem, setProblem] = useState("");
  const [uploaded, setUploaded] = useState(false);

  async function submit(event) {
    event.preventDefault();
    setProblem("");
    setUploaded(false);
    const file = input.current.files[0];
    if (!file) return setProblem("vault.uploadInvalid");
    if (file.size > maxBytes) return setProblem("vault.uploadTooLarge");
    const body = new FormData();
    body.append("file", file);
    const done = await upload.run(() => post("/vault/documents", body));
    if (!done) return undefined;
    setUploaded(true);
    input.current.value = "";
    return documents.reload();
  }

  const save = (item) => fetching.run(async () => {
    const url = URL.createObjectURL(await download(`/vault/documents/${item.id}`));
    const link = document.createElement("a");
    link.href = url;
    link.download = item.originalName;
    link.click();
    setTimeout(() => URL.revokeObjectURL(url), 10000);
  });

  const failure = problem || (upload.error && uploadErrorKey(upload.error));
  return (
    <>
      {storage.data && !storage.data.storageConfigured && <p className="sales-note">{t("vault.storageUnavailable")}</p>}
      {storage.error && <LoadState load={storage} />}
      {storage.data?.storageConfigured && (
        <form className="sales-form" onSubmit={submit}>
          <div className="form-field">
            <label htmlFor="vault-file">{t("vault.uploadLabel")}</label>
            <input id="vault-file" ref={input} type="file" accept=".pdf,.png,.jpg,.jpeg" required />
          </div>
          <div className="sales-submit">
            <button className="primary-link form-submit" type="submit" disabled={upload.busy}>{t("vault.uploadAction")}</button>
          </div>
        </form>
      )}
      {uploaded && <Success>{t("vault.uploaded")}</Success>}
      {failure && <p className="form-error" role="alert">{t(failure)}</p>}
      <ErrorNote error={fetching.error} />
      {!documents.data && <LoadState load={documents} />}
      <ul className="document-list">
        {documents.data?.content.map((item) => (
          <li key={item.id}>
            <span>
              <strong>{item.originalName}</strong>
              <small className="table-subtext">{number(item.sizeBytes)} {t("vault.bytes")} · {dateTime(item.uploadedAt)}</small>
            </span>
            <button className="secondary-link" type="button" disabled={fetching.busy} onClick={() => save(item)}>
              {t("vault.download")}
            </button>
          </li>
        ))}
        {documents.data?.totalElements === 0 && <li>{t("vault.noDocuments")}</li>}
      </ul>
    </>
  );
}

export default function Vault() {
  const { t, money, number, date } = useI18n();
  const sales = useLoad("/sales?size=8&sort=soldAt,desc");
  const orders = useLoad("/orders?size=8&sort=createdAt,desc");
  const documents = useLoad("/vault/documents?size=8&sort=uploadedAt,desc");
  const [active, setActive] = useState("sales");
  const tabs = useRef({});
  const loads = { sales, orders, documents };
  const items = tabKeys.map((key) => ({ key, label: t(`vault.${key}`), count: loads[key].data?.totalElements ?? 0 }));

  function keyDown(event, index) {
    const next = {
      ArrowRight: (index + 1) % tabKeys.length,
      ArrowLeft: (index + tabKeys.length - 1) % tabKeys.length,
      Home: 0,
      End: tabKeys.length - 1,
    }[event.key];
    if (next === undefined) return;
    event.preventDefault();
    setActive(tabKeys[next]);
    tabs.current[tabKeys[next]].focus();
  }

  return (
    <>
      <Eyebrow>{t("vault.title")}</Eyebrow>
      <h1 className="page-title">{t("vault.title")}</h1>
      <p className="page-description">{t("vault.description")}</p>
      <VaultScene items={items} active={active} />
      <div className="dashboard-tools vault-tabs" role="tablist" aria-label={t("vault.data")}>
        {items.map((item, index) => (
          <button key={item.key} type="button" role="tab" className="secondary-link" id={`vault-tab-${item.key}`}
            ref={(element) => { tabs.current[item.key] = element; }}
            aria-selected={active === item.key} aria-controls="vault-panel" tabIndex={active === item.key ? 0 : -1}
            onClick={() => setActive(item.key)} onKeyDown={(event) => keyDown(event, index)}>
            {item.label} <strong>{number(item.count)}</strong>
          </button>
        ))}
      </div>
      <section className="sales-entry vault-panel" id="vault-panel" role="tabpanel" aria-labelledby={`vault-tab-${active}`}>
        <h2>{t({ sales: "vault.recentSales", orders: "vault.recentOrders", documents: "vault.recentDocuments" }[active])}</h2>
        {active === "sales" && (!sales.data ? <LoadState load={sales} /> : (
          <Table head={[t("sales.date"), t("admin.model"), t("sales.quantity"), t("sales.profit")]}>
            {sales.data.content.map((sale) => (
              <tr key={sale.id}><td>{date(sale.soldAt)}</td><td>{sale.model}</td><td>{sale.quantity}</td><td>{money(sale.profit)}</td></tr>
            ))}
            {!sales.data.totalElements && <tr><td colSpan="4">{t("vault.noSales")}</td></tr>}
          </Table>
        ))}
        {active === "orders" && (!orders.data ? <LoadState load={orders} /> : (
          <Table head={[t("order.date"), t("order.status"), t("vault.items"), t("order.total")]}>
            {orders.data.content.map((order) => (
              <tr key={order.id}>
                <td>{date(order.createdAt)}</td><td><OrderStatus status={order.status} /></td>
                <td>{order.items.length}</td><td>{money(order.total)}</td>
              </tr>
            ))}
            {!orders.data.totalElements && <tr><td colSpan="4">{t("vault.noOrders")}</td></tr>}
          </Table>
        ))}
        {active === "documents" && <Documents documents={documents} />}
      </section>
    </>
  );
}
