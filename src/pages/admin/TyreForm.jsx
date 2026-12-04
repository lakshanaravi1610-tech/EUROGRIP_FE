import RecordForm from "../../components/RecordForm.jsx";
import { useI18n } from "../../i18n.jsx";

export default function TyreForm({ params }) {
  const { t } = useI18n();
  const fields = [
    { name: "sku", label: t("admin.sku"), maxLength: 40, autoComplete: "off" },
    { name: "model", label: t("admin.model"), maxLength: 120 },
    { name: "tyreSize", label: t("admin.size"), maxLength: 40, placeholder: "90/90-12" },
    { name: "price", label: t("admin.price"), type: "number", min: "0.01", step: "0.01" },
    { name: "stockQuantity", label: t("admin.stock"), type: "number", min: "0", step: "1" },
  ];
  return (
    <RecordForm id={params.id} fields={fields} apiPath="/admin/tyres" listPath="/admin/inventory"
      title={t(params.id ? "admin.editTyre" : "admin.addTyre")} backLabel={t("admin.backInventory")}
      activeLabel={t("admin.active")} saveLabel={t("admin.save")} />
  );
}
