import { useState } from "react";
import { BackLink, EmptyState, LoadState, PageHeading, Pager, Table } from "../components/ui.jsx";
import { useI18n } from "../i18n.jsx";
import useLoad from "../useLoad.js";
import { BadgeCheck, Trophy } from "lucide-react";

const initial = { period: "WEEK", metric: "SALES", state: "", city: "" };

export default function Leaderboard({ user }) {
  const { t, money, number } = useI18n();
  const [draft, setDraft] = useState(initial);
  const [filters, setFilters] = useState(initial);
  const [page, setPage] = useState(0);
  const board = useLoad(`/leaderboard?${new URLSearchParams({ ...filters, page })}`);
  const set = (key) => (event) => setDraft({ ...draft, [key]: event.target.value });

  function search(event) {
    event.preventDefault();
    setFilters(draft);
    setPage(0);
  }

  const entries = board.data?.entries;
  return (
    <>
      <PageHeading eyebrow={t("leaderboard.eyebrow")} title={t("leaderboard.title")} description={t("leaderboard.description")}
        action={user.role === "MECHANIC"
          ? <BackLink to="/shop">{t("shopProfile.title")}</BackLink>
          : <BackLink to="/">{t("nav.home")}</BackLink>} />
      <form className="leaderboard-filters" onSubmit={search}>
        <label><span>{t("leaderboard.period")}</span>
          <select name="period" value={draft.period} onChange={set("period")}>
            <option value="WEEK">{t("leaderboard.weekly")}</option>
            <option value="MONTH">{t("leaderboard.monthly")}</option>
          </select>
        </label>
        <label><span>{t("leaderboard.ranking")}</span>
          <select name="metric" value={draft.metric} onChange={set("metric")}>
            <option value="SALES">{t("leaderboard.sales")}</option>
            <option value="PROFIT">{t("leaderboard.profit")}</option>
          </select>
        </label>
        <label><span>{t("leaderboard.state")}</span>
          <input name="state" type="search" maxLength="100" value={draft.state} onChange={set("state")}
            placeholder={t("leaderboard.statePlaceholder")} />
        </label>
        <label><span>{t("leaderboard.city")}</span>
          <input name="city" type="search" maxLength="100" value={draft.city} onChange={set("city")}
            placeholder={t("leaderboard.cityPlaceholder")} />
        </label>
        <button className="primary-link" type="submit">{t("catalogue.search")}</button>
      </form>
      <p className="leaderboard-note">{t("leaderboard.note")}</p>
      {!board.data && <LoadState load={board} />}
      {entries?.length === 0 && (
        <EmptyState icon={<Trophy />} title={t("leaderboard.emptyTitle")} copy={t("leaderboard.emptyCopy")} />
      )}
      {entries?.length > 0 && (
        <Table className="leaderboard-table" head={[
          t("leaderboard.rank"), t("leaderboard.shop"), t("leaderboard.location"),
          t("leaderboard.units"), t("leaderboard.profit"), t("leaderboard.points"),
        ]}>
          {entries.map((entry) => (
            <tr key={entry.rank}>
              <td><strong className="leaderboard-rank">{entry.rank}</strong></td>
              <td><span className="premium-mark" aria-hidden="true"><BadgeCheck /></span>{entry.shopName}</td>
              <td>{[entry.city, entry.state].filter(Boolean).join(", ") || "—"}</td>
              <td>{number(entry.tyresSold)}</td>
              <td>{money(entry.profit)}</td>
              <td>{number(entry.pointsEarned)}</td>
            </tr>
          ))}
        </Table>
      )}
      {board.data && <Pager page={page} hasNext={board.data.hasNext} onChange={setPage} />}
    </>
  );
}
