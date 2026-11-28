/**
 * Universal Data Table Export Engine
 * Generates formatted CSVs with UTF-8 BOM for Microsoft Excel compatibility
 */

export function exportToCsv({ filename = 'report.csv', columns = [], data = [] }) {
  if (!data || data.length === 0) {
    return false;
  }

  // Extract headers
  const headerRow = columns.map((col) => `"${(col.header || col.label || col.key || '').replace(/"/g, '""')}"`).join(',');

  // Extract rows
  const rows = data.map((item) => {
    return columns
      .map((col) => {
        let val = '';
        if (typeof col.accessor === 'function') {
          val = col.accessor(item);
        } else if (col.key) {
          val = item[col.key];
        }

        if (val === null || val === undefined) {
          val = '';
        } else if (typeof val === 'object') {
          val = JSON.stringify(val);
        } else {
          val = String(val);
        }

        return `"${val.replace(/"/g, '""')}"`;
      })
      .join(',');
  });

  // Include UTF-8 BOM so Excel opens non-ASCII and formatted text correctly
  const csvContent = '\uFEFF' + [headerRow, ...rows].join('\r\n');
  const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);

  const link = document.createElement('a');
  link.setAttribute('href', url);
  link.setAttribute('download', filename.endsWith('.csv') ? filename : `${filename}.csv`);
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);

  return true;
}

export function printTable({ title = 'University Report', columns = [], data = [] }) {
  const printWindow = window.open('', '_blank');
  if (!printWindow) return false;

  const headerHtml = columns.map((c) => `<th style="padding: 8px 12px; border: 1px solid #cbd5e1; background: #f1f5f9; text-align: left; font-size: 11px; text-transform: uppercase;">${c.header || c.label || c.key}</th>`).join('');

  const rowsHtml = data.map((item) => {
    const cells = columns.map((c) => {
      let val = typeof c.accessor === 'function' ? c.accessor(item) : item[c.key];
      if (val === null || val === undefined) val = '-';
      return `<td style="padding: 8px 12px; border: 1px solid #e2e8f0; font-size: 12px;">${val}</td>`;
    }).join('');
    return `<tr>${cells}</tr>`;
  }).join('');

  printWindow.document.write(`
    <!DOCTYPE html>
    <html>
      <head>
        <title>${title}</title>
        <style>
          body { font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif; padding: 24px; color: #0f172a; }
          .header { margin-bottom: 20px; border-bottom: 2px solid #0e9494; padding-bottom: 12px; }
          .title { font-size: 18px; font-weight: bold; margin: 0; color: #16345C; }
          .meta { font-size: 11px; color: #64748b; margin-top: 4px; }
          table { width: 100%; border-collapse: collapse; margin-top: 16px; }
          @media print {
            body { padding: 0; }
          }
        </style>
      </head>
      <body>
        <div class="header">
          <h1 class="title">UniSmart AI • ${title}</h1>
          <div class="meta">Exported on: ${new Date().toLocaleString()} • Total Records: ${data.length}</div>
        </div>
        <table>
          <thead><tr>${headerHtml}</tr></thead>
          <tbody>${rowsHtml}</tbody>
        </table>
        <script>
          window.onload = function() { window.print(); window.close(); }
        </script>
      </body>
    </html>
  `);
  printWindow.document.close();
  return true;
}
