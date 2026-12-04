import { useState } from "react";
import { EmptyState, LoadState, PageHeading, Pager, Table } from "../../components/ui.jsx";
import { useI18n } from "../../i18n.jsx";
import { Link } from "../../router.jsx";
import useLoad from "../../useLoad.js";
import { Package } from "lucide-react";

export default function Inventory() {
  const { t, money, number } = useI18n();
  const [page, setPage] = useState(0);
  const tyres = useLoad(`/admin/tyres?size=20&sort=model&sort=id&page=${page}`);
  const add = <Link className="primary-link" to="/admin/inventory/new">{t("admin.addTyre")}</Link>;
  return (
    <>
      <PageHeading eyebrow={t("admin.eyebrow")} title={t("admin.inventory")} description={t("admin.inventoryDescription")} action={add} />
      {!tyres.data && <LoadState load={tyres} />}
      {tyres.data?.totalElements === 0 && (
        <EmptyState icon={<Package />} title={t("admin.emptyTitle")} copy={t("admin.emptyCopy")}>{add}</EmptyState>
      )}
      {tyres.data?.totalElements > 0 && (
        <>
          <Table head={[t("admin.sku"), t("admin.model"), t("admin.size"), t("admin.price"), t("admin.stock"), t("admin.status"), t("admin.actions")]}>
            {tyres.data.content.map((tyre) => (
              <tr key={tyre.id}>
                <td>{tyre.sku}</td>
                <td>{tyre.model}</td>
                <td>{tyre.tyreSize}</td>
                <td>{money(tyre.price)}</td>
                <td>{number(tyre.stockQuantity)}</td>
                <td>{t(tyre.active ? "admin.active" : "admin.inactive")}</td>
                <td><Link className="table-action" to={`/admin/inventory/${tyre.id}`}>{t("admin.edit")}</Link></td>
              </tr>
            ))}
          </Table>
          <Pager page={page} totalPages={tyres.data.totalPages} onChange={setPage} />
        </>
      )}
    </>
  );
}
