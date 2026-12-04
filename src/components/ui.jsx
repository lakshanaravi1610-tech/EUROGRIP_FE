import { useEffect, useState } from "react";
import { useI18n } from "../i18n.jsx";
import { Link, navigate } from "../router.jsx";

export function useOnline() {
  const [online, setOnline] = useState(navigator.onLine);
  useEffect(() => {
    const update = () => setOnline(navigator.onLine);
    window.addEventListener("online", update);
    window.addEventListener("offline", update);
    return () => {
      window.removeEventListener("online", update);
      window.removeEventListener("offline", update);
    };
  }, []);
  return online;
}

export function Redirect({ to }) {
  useEffect(() => navigate(to, { replace: true }), [to]);
  return null;
}

export function Eyebrow({ children }) {
  return <p className="eyebrow"><span className="eyebrow-line" />{children}</p>;
}

export function PageHeading({ eyebrow, title, description, children, action }) {
  return (
    <div className="section-heading">
      <div>
        {eyebrow && <Eyebrow>{eyebrow}</Eyebrow>}
        <h1 className="page-title">{title}</h1>
        {description && <p className="page-description">{description}</p>}
        {children}
      </div>
      {action}
    </div>
  );
}

export function BackLink({ to, children }) {
  return <Link className="back-link" to={to}>{children}</Link>;
}

export function Success({ children }) {
  return children ? <p className="success-note" role="status">{children}</p> : null;
}

export function ErrorNote({ error, children }) {
  const { errorText } = useI18n();
  if (!error && !children) return null;
  return <p className="form-error" role="alert">{children || errorText(error)}</p>;
}

/* Shows the loading or failure state of a useLoad result; renders nothing once there is data. */
export function LoadState({ load }) {
  const { t, errorText } = useI18n();
  if (load.error) {
    const offline = load.error.status === 0;
    return (
      <div className="load-error" role="alert">
        <p>{offline ? t("common.needsConnection") : errorText(load.error)}</p>
        <button type="button" className="secondary-link" onClick={load.reload}>{t("common.retry")}</button>
      </div>
    );
  }
  return load.data ? null : <p className="loading" role="status">{t("common.loading")}</p>;
}

export function EmptyState({ icon, title, copy, children }) {
  return (
    <div className="empty-state">
      <span aria-hidden="true">{icon}</span>
      <h2>{title}</h2>
      {copy && <p>{copy}</p>}
      {children}
    </div>
  );
}

/* Page numbers start at 0. Pass `hasNext` where the total number of pages is not known. */
export function Pager({ page, totalPages, hasNext, onChange }) {
  const { t } = useI18n();
  const more = hasNext ?? page + 1 < totalPages;
  if (page === 0 && !more) return null;
  return (
    <nav className="pagination">
      <button type="button" disabled={page === 0} onClick={() => onChange(page - 1)}>{t("catalogue.previous")}</button>
      <span>{totalPages ? `${page + 1} / ${totalPages}` : t("leaderboard.pageNumber", page + 1)}</span>
      <button type="button" disabled={!more} onClick={() => onChange(page + 1)}>{t("catalogue.next")}</button>
    </nav>
  );
}

export function Metric({ icon, label, value, note }) {
  return (
    <article className="metric-card">
      <span className="metric-icon" aria-hidden="true">{icon}</span>
      <p>{label}</p>
      <strong>{value}</strong>
      {note && <small>{note}</small>}
    </article>
  );
}

export function Table({ head, children, className = "" }) {
  return (
    <div className="table-wrap">
      <table className={`inventory-table ${className}`}>
        <thead><tr>{head.map((label) => <th key={label}>{label}</th>)}</tr></thead>
        <tbody>{children}</tbody>
      </table>
    </div>
  );
}

export function Field({ id, label, children }) {
  return (
    <div className="form-field">
      <label htmlFor={id}>{label}</label>
      {children}
    </div>
  );
}
