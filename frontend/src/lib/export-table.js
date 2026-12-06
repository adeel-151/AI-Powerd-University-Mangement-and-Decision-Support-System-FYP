import { escapeHtml } from './formatters';

/**
 * Universal Data Table Export Engine
 * Generates formatted CSVs with UTF-8 BOM for Microsoft Excel compatibility
 */
export function exportMatrixToCsv(filename = 'report.csv', rows = []) {
  if (!Array.isArray(rows) || rows.length === 0) {
    return false;
  }

  const sanitizeCell = (raw) => {
    let val = raw === null || raw === undefined ? '' : typeof raw === 'object' ? JSON.stringify(raw) : String(raw);
    if (/^[=+\-@\t\r]/.test(val)) {
      val = `'${val}`;
    }
    return `"${val.replace(/"/g, '""')}"`;
  };

  const csvContent =
    '\uFEFF' + rows.map((row) => (Array.isArray(row) ? row.map(sanitizeCell).join(',') : '')).join('\r\n');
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

export function exportToCsv({ filename = 'report.csv', columns = [], data = [] }) {
  if (!data || data.length === 0) {
    return false;
  }

  const sanitizeCell = (raw) => {
    let val = raw === null || raw === undefined ? '' : typeof raw === 'object' ? JSON.stringify(raw) : String(raw);
    if (/^[=+\-@\t\r]/.test(val)) {
      val = `'${val}`;
    }
    return `"${val.replace(/"/g, '""')}"`;
  };

  const headerRow = columns
    .map((col) => `"${String(col.header || col.label || col.key || '').replace(/"/g, '""')}"`)
    .join(',');

  const rows = data.map((item) =>
    columns
      .map((col) => {
        const val = typeof col.accessor === 'function' ? col.accessor(item) : col.key ? item[col.key] : '';
        return sanitizeCell(val);
      })
      .join(',')
  );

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

  const safeTitle = escapeHtml(title);
  const headerHtml = columns
    .map(
      (c) =>
        `<th style="padding: 8px 12px; border: 1px solid #cbd5e1; background: #f1f5f9; text-align: left; font-size: 11px; text-transform: uppercase;">${escapeHtml(
          c.header || c.label || c.key
        )}</th>`
    )
    .join('');

  const rowsHtml = data
    .map((item) => {
      const cells = columns
        .map((c) => {
          const val = typeof c.accessor === 'function' ? c.accessor(item) : item[c.key];
          const text = val === null || val === undefined || val === '' ? '-' : escapeHtml(val);
          return `<td style="padding: 8px 12px; border: 1px solid #e2e8f0; font-size: 12px;">${text}</td>`;
        })
        .join('');
      return `<tr>${cells}</tr>`;
    })
    .join('');

  printWindow.document.write(`
    <!DOCTYPE html>
    <html>
      <head>
        <title>${safeTitle}</title>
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
          <h1 class="title">UniSmart AI • ${safeTitle}</h1>
          <div class="meta">Exported on: ${escapeHtml(new Date().toLocaleString())} • Total Records: ${data.length}</div>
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

/**
 * Parses an RFC 4180 CSV string (including escaped "" quotes inside quoted fields)
 * into an array of header-keyed row objects.
 */
export function parseCsvString(text) {
  if (!text || typeof text !== 'string') return [];
  const lines = text.split(/\r\n|\n/).filter((line) => line.trim().length > 0);
  if (lines.length < 2) return [];

  const parseLine = (line) => {
    const result = [];
    let cur = '';
    let inQuotes = false;
    for (let i = 0; i < line.length; i++) {
      const c = line[i];
      if (c === '"') {
        if (inQuotes && line[i + 1] === '"') {
          cur += '"';
          i += 1;
        } else {
          inQuotes = !inQuotes;
        }
      } else if (c === ',' && !inQuotes) {
        result.push(cur.trim());
        cur = '';
      } else {
        cur += c;
      }
    }
    result.push(cur.trim());
    return result;
  };

  const headers = parseLine(lines[0]).map((h) => h.trim());
  const rows = [];

  for (let i = 1; i < lines.length; i++) {
    const values = parseLine(lines[i]);
    if (values.length === 0 || (values.length === 1 && !values[0])) continue;

    const rowObj = {};
    headers.forEach((h, hIdx) => {
      rowObj[h] = values[hIdx] !== undefined ? values[hIdx] : '';
    });
    rows.push(rowObj);
  }

  return rows;
}
