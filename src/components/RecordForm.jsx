import { useState } from "react";
import { post, put } from "../api.js";
import { useI18n } from "../i18n.jsx";
import { navigate } from "../router.jsx";
import useAction from "../useAction.js";
import useLoad from "../useLoad.js";
import { BackLink, ErrorNote, Field, LoadState, PageHeading } from "./ui.jsx";

function Control({ field, value, onChange }) {
  const { name, options, multiline, label, ...attributes } = field;
  const shared = { id: name, required: true, value, onChange: (event) => onChange(event.target.value) };
  if (options) {
    return (
      <select {...shared}>
        {options.map(([option, text]) => <option key={option} value={option}>{text}</option>)}
      </select>
    );
  }
  return multiline ? <textarea rows="3" {...shared} {...attributes} /> : <input {...shared} {...attributes} />;
}

function Editor({ record, fields, apiPath, listPath, activeLabel, saveLabel }) {
  const { t } = useI18n();
  const [values, setValues] = useState(() => Object.fromEntries(fields.map((field) => [field.name, record?.[field.name] ?? ""])));
  const [active, setActive] = useState(record?.active ?? true);
  const action = useAction();

  async function submit(event) {
    event.preventDefault();
    const body = { ...values, active };
    const done = await action.run(() => (record ? put(`${apiPath}/${record.id}`, body) : post(apiPath, body)));
    if (done) navigate(listPath);
  }

  return (
    <form className="product-form" onSubmit={submit}>
      {fields.map((field) => (
        <Field key={field.name} id={field.name} label={field.label}>
          <Control field={field} value={values[field.name]}
            onChange={(value) => setValues({ ...values, [field.name]: value })} />
        </Field>
      ))}
      {record && (
        <label className="checkbox-field">
          <input type="checkbox" checked={active} onChange={(event) => setActive(event.target.checked)} />
          <span>{activeLabel}</span>
        </label>
      )}
      <ErrorNote error={action.error} />
      <div className="form-actions">
        <BackLink to={listPath}>{t("admin.cancel")}</BackLink>
        <button className="primary-link form-submit" type="submit" disabled={action.busy}>{saveLabel}</button>
      </div>
    </form>
  );
}

function Existing({ id, ...props }) {
  const record = useLoad(`${props.apiPath}/${id}`);
  return record.data ? <Editor record={record.data} {...props} /> : <LoadState load={record} />;
}

/* Create or edit one admin record. Without an id the form creates a new one. */
export default function RecordForm({ id, title, backLabel, ...props }) {
  const { t } = useI18n();
  return (
    <>
      <PageHeading eyebrow={t("admin.eyebrow")} title={title} action={<BackLink to={props.listPath}>{backLabel}</BackLink>} />
      {id ? <Existing id={id} {...props} /> : <Editor {...props} />}
    </>
  );
}
