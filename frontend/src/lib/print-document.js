import { escapeHtml } from './formatters';

/**
 * Universal Print Utility for UniSmart AI
 * Creates an isolated, clean print iframe to print official university documents
 * without background modal artifacts, fixed positioning clipping, or scrollbar cutoffs.
 */
export function printElementById(elementId, documentTitle = 'Official University Document') {
  const element = document.getElementById(elementId);
  if (!element) {
    window.print();
    return;
  }

  // 1. Create a hidden iframe
  const iframe = document.createElement('iframe');
  iframe.style.position = 'fixed';
  iframe.style.right = '0';
  iframe.style.bottom = '0';
  iframe.style.width = '0';
  iframe.style.height = '0';
  iframe.style.border = '0';
  iframe.id = 'print-engine-iframe';
  document.body.appendChild(iframe);

  const doc = iframe.contentWindow.document;

  // 2. Gather all page stylesheets and styles
  let styles = '';
  document.querySelectorAll('link[rel="stylesheet"], style').forEach((node) => {
    styles += node.outerHTML;
  });

  // 3. Render HTML inside the iframe with high-contrast print typography
  doc.open();
  doc.write(`
    <!DOCTYPE html>
    <html lang="en">
      <head>
        <meta charset="UTF-8">
        <title>${escapeHtml(documentTitle)}</title>
        ${styles}
        <style>
          @page {
            size: auto;
            margin: 8mm;
          }
          *, *::before, *::after {
            box-sizing: border-box !important;
            -webkit-print-color-adjust: exact !important;
            print-color-adjust: exact !important;
            color-adjust: exact !important;
          }
          html, body {
            background-color: #ffffff !important;
            color: #0f172a !important;
            margin: 0 !important;
            padding: 0 !important;
            font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, "Helvetica Neue", Arial, sans-serif !important;
            width: 100% !important;
            height: auto !important;
            overflow: visible !important;
          }
          .no-print {
            display: none !important;
          }
          .print-paper {
            background: #ffffff !important;
            color: #0f172a !important;
            box-shadow: none !important;
            border: 1px solid #cbd5e1 !important;
            width: 100% !important;
            page-break-inside: avoid !important;
          }
          /* Print 3-copy side by side on landscape or clean stacked */
          .challan-grid-3copy {
            display: grid !important;
            grid-template-columns: repeat(3, minmax(0, 1fr)) !important;
            gap: 12px !important;
            width: 100% !important;
          }
        </style>
      </head>
      <body>
        <div style="padding: 10px; background: #ffffff;">
          ${element.innerHTML}
        </div>
      </body>
    </html>
  `);
  doc.close();

  // 4. Trigger print once loaded
  iframe.contentWindow.focus();
  setTimeout(() => {
    try {
      iframe.contentWindow.print();
    } catch {
      // Fallback if browser security blocks iframe print
      window.print();
    } finally {
      // Clean up iframe after print dialog closes
      setTimeout(() => {
        if (document.body.contains(iframe)) {
          document.body.removeChild(iframe);
        }
      }, 1500);
    }
  }, 350);
}
