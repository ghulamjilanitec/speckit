/** CSV generation and browser download helpers. */
export function toCsv(rows, columns) {
  const cols = columns || (rows.length ? Object.keys(rows[0]) : []);
  const escape = v => `"${String(v ?? '').replace(/"/g, '""')}"`;
  const lines = [cols.map(escape).join(',')];
  for (const row of rows) lines.push(cols.map(c => escape(row[c])).join(','));
  return lines.join('\r\n');
}
export function downloadCsv(filename, rows, columns) {
  const content = '\ufeff' + toCsv(rows, columns);
  const blob = new Blob([content], { type: 'text/csv;charset=utf-8;' });
  const href = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = href; a.download = filename.endsWith('.csv') ? filename : `${filename}.csv`;
  document.body.appendChild(a); a.click(); a.remove();
  setTimeout(() => URL.revokeObjectURL(href), 1000);
}
