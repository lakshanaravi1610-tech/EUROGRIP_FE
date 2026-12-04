import RecordForm from "../../components/RecordForm.jsx";
import { useI18n } from "../../i18n.jsx";

export default function RewardForm({ params }) {
  const { t } = useI18n();
  const fields = [
    { name: "name", label: t("rewards.reward"), maxLength: 120 },
    { name: "description", label: t("rewards.descriptionLabel"), maxLength: 500, multiline: true },
    {
      name: "category",
      label: t("rewards.category"),
      options: [["", t("rewards.chooseCategory")], ["TOOLS", t("rewards.tools")], ["MERCHANDISE", t("rewards.merchandise")]],
    },
    { name: "pointsCost", label: t("rewards.pointsCost"), type: "number", min: "1", step: "1" },
    { name: "stockQuantity", label: t("rewards.stock"), type: "number", min: "0", step: "1" },
  ];
  return (
    <RecordForm id={params.id} fields={fields} apiPath="/admin/rewards" listPath="/admin/rewards"
      title={t(params.id ? "admin.editReward" : "admin.addReward")} backLabel={t("admin.backRewards")}
      activeLabel={t("admin.active")} saveLabel={t("admin.saveReward")} />
  );
}
