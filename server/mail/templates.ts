import dayjs from 'dayjs'

import type {
  invoiceMakerClients,
  invoiceMakerInvoices,
  invoiceMakerItems,
  invoiceMakerReceiptItems,
  invoiceMakerReceipts,
  invoiceMakerSettings
} from '../schema.drizzle'

type Client = typeof invoiceMakerClients.$inferSelect
type Invoice = typeof invoiceMakerInvoices.$inferSelect
type InvoiceItem = typeof invoiceMakerItems.$inferSelect
type Receipt = typeof invoiceMakerReceipts.$inferSelect
type ReceiptItem = typeof invoiceMakerReceiptItems.$inferSelect
type Settings = typeof invoiceMakerSettings.$inferSelect

interface DocumentTotalsInput {
  tax_type: string
  tax_amount: number
  discount_type: string
  discount_amount: number
  shipping_amount: number
}

interface LineItemInput {
  description: string
  quantity: number
  rate: number
}

interface RenderedEmail {
  subject: string
  text: string
  html: string
}

function escapeHtml(value: string): string {
  return value
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;')
}

function calculateTotal(
  document: DocumentTotalsInput,
  items: LineItemInput[]
): number {
  const subtotal = items.reduce(
    (sum, item) => sum + item.quantity * item.rate,
    0
  )

  const tax =
    document.tax_type === 'rate'
      ? (subtotal * document.tax_amount) / 100
      : document.tax_type === 'fixed'
        ? document.tax_amount
        : 0

  const discount =
    document.discount_type === 'rate'
      ? (subtotal * document.discount_amount) / 100
      : document.discount_type === 'fixed'
        ? document.discount_amount
        : 0

  return subtotal + tax - discount + (document.shipping_amount || 0)
}

function formatAmount(value: number, currencySymbol: string): string {
  return `${currencySymbol || 'RM'} ${value.toLocaleString('en-MY', {
    maximumFractionDigits: 2,
    minimumFractionDigits: 2
  })}`
}

function formatDate(value: Date): string {
  return dayjs(value).format('DD MMM YYYY')
}

function formatItemList(items: LineItemInput[]): string {
  const descriptions = items
    .map(item => item.description.trim())
    .filter(Boolean)

  if (descriptions.length === 0) return 'items'
  if (descriptions.length === 1) return descriptions[0]!
  if (descriptions.length === 2)
    return `${descriptions[0]} and ${descriptions[1]}`

  return `${descriptions.slice(0, -1).join(', ')}, and ${
    descriptions[descriptions.length - 1]
  }`
}

function formatFooter(settings: Settings): string {
  return [
    'Best regards,',
    settings.issuer_name,
    `${settings.designation}, ${settings.company_name}`,
    settings.company_email
  ].join('\n')
}

function formatFooterHtml(settings: Settings): string {
  return [
    'Best regards,',
    escapeHtml(settings.issuer_name),
    `${escapeHtml(settings.designation)}, ${escapeHtml(settings.company_name)}`,
    escapeHtml(settings.company_email)
  ].join('<br>\n')
}

export function buildReceiptEmail({
  receipt,
  items,
  client,
  settings
}: {
  receipt: Receipt
  items: ReceiptItem[]
  client: Client
  settings: Settings
}): RenderedEmail {
  const total = calculateTotal(receipt, items)
  const formattedTotal = formatAmount(total, settings.currency_symbol)
  const referenceNumber = receipt.reference_number || '-'
  const paymentMethod = receipt.payment_method || '-'
  const formattedDate = formatDate(receipt.date)

  return {
    subject: `Receipt ${receipt.receipt_number} – Payment Received`,
    text: [
      `Dear ${client.name},`,
      '',
      `Please find attached Receipt ${receipt.receipt_number} acknowledging the payment of ${formattedTotal} for document ref no. ${referenceNumber}.`,
      '',
      `The payment was received via ${paymentMethod} on ${formattedDate}.`,
      '',
      'Thank you for your payment.',
      '',
      formatFooter(settings)
    ].join('\n'),
    html: [
      `<p>Dear ${escapeHtml(client.name)},</p>`,
      `<p>Please find attached Receipt <strong>${escapeHtml(receipt.receipt_number)}</strong> acknowledging the payment of <strong>${escapeHtml(formattedTotal)}</strong> for document ref no. <strong>${escapeHtml(referenceNumber)}</strong>.</p>`,
      `<p>The payment was received via <strong>${escapeHtml(paymentMethod)}</strong> on <strong>${escapeHtml(formattedDate)}</strong>.</p>`,
      '<p>Thank you for your payment.</p>',
      `<p>${formatFooterHtml(settings)}</p>`
    ].join('\n')
  }
}

export function buildInvoiceEmail({
  invoice,
  items,
  client,
  settings
}: {
  invoice: Invoice
  items: InvoiceItem[]
  client: Client
  settings: Settings
}): RenderedEmail {
  const total = calculateTotal(invoice, items)
  const formattedTotal = formatAmount(total, settings.currency_symbol)
  const formattedDueDate = formatDate(invoice.due_date)
  const itemList = formatItemList(items)

  return {
    subject: `Invoice ${invoice.invoice_number} – ${client.name}`,
    text: [
      `Dear ${client.name},`,
      '',
      `Please find attached Invoice ${invoice.invoice_number} for the balance covering the ${itemList}.`,
      '',
      `The total invoice amount is ${formattedTotal}, with payment due by ${formattedDueDate}.  Please let me know if you have any questions regarding the invoice.`,
      '',
      'Thank you.',
      '',
      formatFooter(settings)
    ].join('\n'),
    html: [
      `<p>Dear ${escapeHtml(client.name)},</p>`,
      `<p>Please find attached Invoice <strong>${escapeHtml(invoice.invoice_number)}</strong> for the balance covering the <strong>${escapeHtml(itemList)}</strong>.</p>`,
      `<p>The total invoice amount is <strong>${escapeHtml(formattedTotal)}</strong>, with payment due by <strong>${escapeHtml(formattedDueDate)}</strong>.  Please let me know if you have any questions regarding the invoice.</p>`,
      '<p>Thank you.</p>',
      `<p>${formatFooterHtml(settings)}</p>`
    ].join('\n')
  }
}
