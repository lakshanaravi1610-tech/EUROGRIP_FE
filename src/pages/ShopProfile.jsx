import { useState } from "react";
import { put } from "../api.js";
import { BackLink, ErrorNote, Field, LoadState, PageHeading, Success } from "../components/ui.jsx";
import { useI18n } from "../i18n.jsx";
import useAction from "../useAction.js";
import useLoad from "../useLoad.js";

function ProfileForm({ profile }) {
  const { t } = useI18n();
  const [form, setForm] = useState({ name: profile.name ?? "", city: profile.city ?? "", state: profile.state ?? "" });
  const [saved, setSaved] = useState(false);
  const action = useAction();
  const set = (key) => (event) => { setForm({ ...form, [key]: event.target.value }); setSaved(false); };

  async function submit(event) {
    event.preventDefault();
    setSaved(await action.run(async () => {
      const next = await put("/shop-profile", form);
      setForm({ name: next.name ?? "", city: next.city ?? "", state: next.state ?? "" });
    }));
  }

  return (
    <>
      {saved && <Success>{t("shopProfile.saved")}</Success>}
      <form className="product-form" onSubmit={submit}>
        <Field id="name" label={t("shopProfile.name")}>
          <input id="name" maxLength="160" required value={form.name} onChange={set("name")} />
        </Field>
        <Field id="city" label={t("shopProfile.city")}>
          <input id="city" maxLength="100" value={form.city} onChange={set("city")} />
        </Field>
        <Field id="state" label={t("shopProfile.state")}>
          <input id="state" maxLength="100" value={form.state} onChange={set("state")} />
        </Field>
        <ErrorNote error={action.error} />
        <div className="form-actions">
          <BackLink to="/">{t("admin.cancel")}</BackLink>
          <button className="primary-link form-submit" type="submit" disabled={action.busy}>{t("shopProfile.save")}</button>
        </div>
      </form>
    </>
  );
}

export default function ShopProfile() {
  const { t } = useI18n();
  const profile = useLoad("/shop-profile");
  return (
    <>
      <PageHeading eyebrow={t("shopProfile.eyebrow")} title={t("shopProfile.title")} description={t("shopProfile.description")}
        action={<BackLink to="/leaderboard">{t("leaderboard.title")}</BackLink>} />
      {profile.data ? <ProfileForm profile={profile.data} /> : <LoadState load={profile} />}
    </>
  );
}
