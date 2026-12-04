import { useEffect, useState } from "react";
import { Eyebrow, useOnline } from "../components/ui.jsx";
import { useI18n } from "../i18n.jsx";
import { removeEntry, syncNow, useOutbox } from "../offline/queue.js";
import { Link } from "../router.jsx";
import { Wifi, WifiOff } from "lucide-react";

const stateKey = { queued: "offline.waiting", "auth-needed": "offline.authNeeded", "needs-attention": "offline.needsReview" };

export default function OfflineQueue({ user }) {
  const { t, dateTime } = useI18n();
  const online = useOnline();
  const outbox = useOutbox(user.id);
  const [savedTyres, setSavedTyres] = useState(null);

  useEffect(() => {
    self.EurogripOffline.store.getCatalogue(user.id)
      .then((tyres) => setSavedTyres(tyres.length))
      .catch(() => setSavedTyres(0));
  }, [user.id]);

  return (
    <>
      <section className="welcome-card">
        <span className="welcome-icon" aria-hidden="true">{online ? <Wifi /> : <WifiOff />}</span>
        <div>
          <Eyebrow>{t("offline.eyebrow")}</Eyebrow>
          <h1 className="auth-title">{t("offline.title")}</h1>
          <p className="dashboard-copy">{t("offline.description")}</p>
          <span className="role-badge">{t(online ? "offline.status.online" : "offline.status.offline")}</span>
        </div>
      </section>
      {!outbox.available && <p className="form-error" role="alert">{t("offline.status.unavailable")}</p>}
      {savedTyres === 0 && <p className="notice" role="status">{t("offline.noProducts")}</p>}
      <div className="dashboard-tools">
        <Link className="primary-link" to="/sales">{t("offline.saleKind")}</Link>
        <Link className="secondary-link" to="/orders/new">{t("offline.orderKind")}</Link>
      </div>
      <section className="sales-entry queue-panel">
        <h2>{t("offline.queueTitle")}</h2>
        {!outbox.entries.length && <p className="sales-note">{t("offline.queueEmpty")}</p>}
        <ul className="document-list">
          {outbox.entries.map((entry) => (
            <li key={entry.id}>
              <span>
                <strong>{entry.description}</strong>
                <small className="table-subtext">{dateTime(entry.createdAt)} · {t(stateKey[entry.state] ?? "offline.waiting")}</small>
              </span>
              <button className="secondary-link" type="button" onClick={() => removeEntry(entry.id)}>{t("offline.remove")}</button>
            </li>
          ))}
        </ul>
        <button className="secondary-link" type="button" disabled={!online || outbox.syncing} onClick={() => syncNow()}>
          {t(outbox.syncing ? "offline.status.syncing" : "offline.syncNow")}
        </button>
      </section>
    </>
  );
}
