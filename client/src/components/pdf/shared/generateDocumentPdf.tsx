import { pdf } from '@react-pdf/renderer'

import { InvoicePdf } from '../documents/InvoicePdf'
import { ReceiptPdf } from '../documents/ReceiptPdf'
import { ensurePdfFont, resolveMediaDataUrl } from './fonts'
import type {
  Invoice,
  PdfCalculations,
  Receipt,
  Settings
} from './types'

type GenerateDocumentPdfOptions =
  | {
      type: 'invoice'
      data: Invoice
      settings: Settings
      currencySymbol: string
      calculations: PdfCalculations
    }
  | {
      type: 'receipt'
      data: Receipt
      settings: Settings
      currencySymbol: string
      calculations: PdfCalculations
    }

export async function generateDocumentPdfBlob(
  options: GenerateDocumentPdfOptions
): Promise<Blob> {
  await ensurePdfFont()

  const logoSrc = await resolveMediaDataUrl(options.settings.default_logo)

  if (options.type === 'invoice') {
    return pdf(
      <InvoicePdf
        calculations={options.calculations}
        currencySymbol={options.currencySymbol}
        invoice={options.data}
        logoSrc={logoSrc}
        settings={options.settings}
      />
    ).toBlob()
  }

  return pdf(
    <ReceiptPdf
      calculations={options.calculations}
      currencySymbol={options.currencySymbol}
      logoSrc={logoSrc}
      receipt={options.data}
      settings={options.settings}
    />
  ).toBlob()
}
