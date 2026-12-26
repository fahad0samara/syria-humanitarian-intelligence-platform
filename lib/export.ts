'use client';

function escapeCsvCell(value: unknown): string {
  const str = String(value ?? '');
  if (/[",\n\r]/.test(str)) {
    return `"${str.replace(/"/g, '""')}"`;
  }
  return str;
}

function triggerDownload(blob: Blob, filename: string) {
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

export function downloadCSV(
  rows: Record<string, unknown>[],
  filename: string
) {
  if (rows.length === 0) {
    const blob = new Blob(['\uFEFF# SYNTHETIC DEMO DATA — no matching rows\n'], {
      type: 'text/csv;charset=utf-8;',
    });
    triggerDownload(blob, filename);
    return;
  }
  const headers = Object.keys(rows[0]);
  const lines = [
    '# SYNTHETIC DEMO DATA — for demonstration only, not operational decisions.',
    headers.map(escapeCsvCell).join(','),
    ...rows.map((row) => headers.map((h) => escapeCsvCell(row[h])).join(',')),
  ];
  const blob = new Blob(['\uFEFF' + lines.join('\r\n')], {
    type: 'text/csv;charset=utf-8;',
  });
  triggerDownload(blob, filename);
}

export function downloadJSON(payload: unknown, filename: string) {
  const wrapped = {
    notice: 'SYNTHETIC DEMO DATA — for demonstration only, not operational decisions.',
    exportedAt: new Date().toISOString(),
    data: payload,
  };
  const blob = new Blob([JSON.stringify(wrapped, null, 2)], {
    type: 'application/json;charset=utf-8;',
  });
  triggerDownload(blob, filename);
}

export function downloadText(content: string, filename: string) {
  const header =
    'SYNTHETIC DEMO DATA — for demonstration only, not operational decisions.\n' +
    '====================================================================\n\n';
  const blob = new Blob(['\uFEFF' + header + content], {
    type: 'text/plain;charset=utf-8;',
  });
  triggerDownload(blob, filename);
}
