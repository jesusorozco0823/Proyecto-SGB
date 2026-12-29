import { apiClient } from '@/lib/api-client';
import { formatCop } from '@/lib/money';

type Receipt = {
  kind: 'appointment' | 'order';
  client: string;
  barber?: string;
  when: string;
  services?: { name: string; price: number }[];
  items?: { name: string; quantity: number; price: number }[];
  depositAmount?: number;
  depositStatus?: string;
  total?: number;
  paymentStatus?: string;
  status: string;
};

const depositLabel: Record<string, string> = {
  pending: 'Pendiente',
  paid: 'Pagada',
  waived: 'No aplica',
};

const paymentLabel: Record<string, string> = {
  pending: 'Pendiente',
  paid: 'Pagado',
};

const statusLabel: Record<string, string> = {
  scheduled: 'Programada',
  completed: 'Completada',
  cancelled: 'Cancelada',
  no_show: 'Inasistencia',
  pending: 'Pendiente',
  paid: 'Pagado',
  delivered: 'Entregado',
};

function escapeHtml(value: string) {
  return value.replace(/[&<>]/g, (char) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;' })[char] ?? char);
}

function money(value: number) {
  return formatCop(value);
}

export function formatReceiptWhen(value: string) {
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return value;
  return new Intl.DateTimeFormat('es-ES', { dateStyle: 'full', timeStyle: 'short' }).format(date);
}

export function labelDeposit(status: string) {
  return depositLabel[status] ?? status;
}

export function labelStatus(status: string) {
  return statusLabel[status] ?? status;
}

function receiptHtml(receipt: Receipt) {
  const lines = receipt.kind === 'order'
    ? (receipt.items ?? []).map((item) => `<tr><td>${escapeHtml(item.name)} x ${item.quantity}</td><td>${money(item.price)}</td></tr>`).join('')
    : (receipt.services ?? []).map((item) => `<tr><td>${escapeHtml(item.name)}</td><td>${money(item.price)}</td></tr>`).join('');
  const serviceTotal = (receipt.services ?? []).reduce((sum, item) => sum + item.price, 0);
  const summary = receipt.kind === 'order'
    ? `<p>Pago: ${escapeHtml(paymentLabel[receipt.paymentStatus ?? ''] ?? receipt.paymentStatus ?? '')}</p><p><strong>Total: ${money(receipt.total ?? 0)}</strong></p>`
    : `<p>Abono: ${money(receipt.depositAmount ?? 0)} · ${escapeHtml(labelDeposit(receipt.depositStatus ?? ''))}</p><p><strong>Total del servicio: ${money(serviceTotal)}</strong></p>`;
  return `<!doctype html><html lang="es"><head><meta charset="utf-8"><title>Comprobante · SGB Barberías</title><style>
    :root{color-scheme:light}
    body{margin:0;background:#F5F3EF;color:#2E2824;font-family:Georgia,"Times New Roman",serif}
    main{max-width:420px;margin:32px auto;padding:28px 28px 32px;background:#fffdf9;border:1px solid #d9d0c6;border-radius:18px}
    .brand{letter-spacing:.18em;text-transform:uppercase;font-size:11px;color:#473B33;margin:0 0 8px}
    h1{margin:0 0 18px;font-size:28px;font-weight:600;color:#2E2824}
    p{margin:0 0 10px;line-height:1.45}
    .meta{color:#473B33;font-size:14px}
    table{width:100%;border-collapse:collapse;margin:18px 0}
    td{padding:10px 0;border-bottom:1px solid #e4dcd3;font-size:15px}
    td:last-child{text-align:right;font-variant-numeric:tabular-nums}
    .sum{margin-top:8px;padding-top:12px;border-top:1px solid #473B33}
    strong{color:#2E2824}
  </style></head><body><main><p class="brand">SGB Barberías</p><h1>Comprobante</h1><p>Cliente: ${escapeHtml(receipt.client)}</p>${receipt.barber ? `<p>Barbero: ${escapeHtml(receipt.barber)}</p>` : ''}<p class="meta">${escapeHtml(formatReceiptWhen(receipt.when))}</p><p class="meta">Estado: ${escapeHtml(labelStatus(receipt.status))}</p><table>${lines}</table><div class="sum">${summary}</div></main></body></html>`;
}

export function printReceipt(receipt: Receipt) {
  const popup = window.open('', '_blank');
  if (!popup) {
    throw new Error('El navegador bloqueó la ventana de impresión.');
  }
  popup.document.open();
  popup.document.write(receiptHtml(receipt));
  popup.document.close();
  popup.focus();
  popup.print();
}

export async function openReceipt(path: string) {
  const popup = window.open('', '_blank');
  if (!popup) {
    throw new Error('El navegador bloqueó la ventana del comprobante.');
  }
  try {
    const receipt = await apiClient.get<Receipt>(path);
    popup.document.open();
    popup.document.write(receiptHtml(receipt));
    popup.document.close();
  } catch (error) {
    popup.close();
    throw error;
  }
}
