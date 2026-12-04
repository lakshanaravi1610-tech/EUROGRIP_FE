import { useState } from "react";
import { useI18n } from "../i18n.jsx";
import { matches } from "../offline/catalogue.js";

const pageSize = 20;

/* Searching and paging over the saved catalogue, so both also work without a connection. */
export function useTyrePages(tyres) {
  const [search, setSearch] = useState("");
  const [page, setPage] = useState(0);
  const found = (tyres ?? []).filter((tyre) => matches(tyre, search));
  const totalPages = Math.max(1, Math.ceil(found.length / pageSize));
  const current = Math.min(page, totalPages - 1);
  return {
    search,
    setSearch: (value) => { setSearch(value); setPage(0); },
    page: current,
    setPage,
    totalPages,
    total: found.length,
    shown: found.slice(current * pageSize, (current + 1) * pageSize),
  };
}

export function SearchBox({ value, onChange }) {
  const { t } = useI18n();
  return (
    <div className="search-form" role="search">
      <input type="search" aria-label={t("catalogue.searchLabel")} placeholder={t("catalogue.searchPlaceholder")}
        value={value} onChange={(event) => onChange(event.target.value)}
        onKeyDown={(event) => event.key === "Enter" && event.preventDefault()} />
    </div>
  );
}
