/*
 * Horizontal bar charts. Every value is written beside its bar and repeated in a table on the same page,
 * so nothing depends on colour or on hovering. Bars share one scale, starting at zero.
 */
function Bar({ value, largest, series, label, display }) {
  const fraction = largest ? Math.abs(value) / largest : 0;
  return (
    <div className="bar-track" tabIndex="0" aria-label={`${label}: ${display}`}>
      <span className={`bar series-${series}${value < 0 ? " negative" : ""}`} style={{ "--fraction": fraction }} />
      <span className="bar-value">{display}</span>
      <span className="chart-tip" aria-hidden="true">{label}<strong>{display}</strong></span>
    </div>
  );
}

const largestOf = (values) => Math.max(0, ...values.map(Math.abs));

/* One measure across several items. */
export function BarChart({ title, rows }) {
  const largest = largestOf(rows.map((row) => Number(row.value)));
  return (
    <figure className="chart">
      <figcaption>{title}</figcaption>
      {rows.map((row) => (
        <div className="bar-row" key={row.key}>
          <span className="bar-label">{row.label}</span>
          <Bar series={1} value={Number(row.value)} largest={largest} display={row.display}
            label={row.detail ?? row.label} />
        </div>
      ))}
    </figure>
  );
}

/* The same measure for two or more series in each category, with a legend. */
export function GroupedBarChart({ label, series, categories }) {
  const largest = largestOf(categories.flatMap((category) => category.values.map((item) => Number(item.value))));
  return (
    <figure className="chart" aria-label={label}>
      <ul className="chart-legend">
        {series.map((name, index) => (
          <li key={name}><span className={`legend-key series-${index + 1}`} />{name}</li>
        ))}
      </ul>
      {categories.map((category) => (
        <div className="bar-row" key={category.key}>
          <span className="bar-label">{category.label}</span>
          <div className="bar-group">
            {category.values.map((item, index) => (
              <Bar key={series[index]} series={index + 1} value={Number(item.value)} largest={largest}
                display={item.display} label={`${category.label} · ${series[index]}`} />
            ))}
          </div>
        </div>
      ))}
    </figure>
  );
}
