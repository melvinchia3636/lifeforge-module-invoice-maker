import { zodResolver } from '@hookform/resolvers/zod'
import { useQuery, useQueryClient } from '@tanstack/react-query'
import { useEffect, useMemo } from 'react'
import { useForm } from 'react-hook-form'
import z from 'zod'

import { useModuleTranslation } from '@lifeforge/localization'
import { FormModal, TextField, toast } from '@lifeforge/ui'

import { generateDocumentPdfBlob } from '@/components/pdf/shared/generateDocumentPdf'
import type {
  Invoice,
  PdfCalculations,
  Receipt,
  Settings
} from '@/components/pdf/shared/types'
import { forgeAPI } from '@/manifest'

interface SendDocumentEmailData {
  type: 'invoice' | 'receipt'
  data: Invoice | Receipt
  settings: Settings
  currencySymbol: string
  calculations: PdfCalculations
}

interface SendDocumentEmailModalProps {
  data: SendDocumentEmailData
  onClose: () => void
}

export default function SendDocumentEmailModal({
  data: { type, data, settings, currencySymbol, calculations },
  onClose
}: SendDocumentEmailModalProps) {
  const { t } = useModuleTranslation()
  const queryClient = useQueryClient()

  const schema = useMemo(
    () =>
      z.object({
        recipient: z
          .string()
          .trim()
          .min(1, t('validation.emailRequired'))
          .email(t('validation.emailInvalid'))
      }),
    [t]
  )

  const clientQuery = useQuery(
    forgeAPI.clients.getById.input({ id: data.bill_to || '' }).queryOptions({
      enabled: Boolean(data.bill_to) && !data.expand?.bill_to?.email
    })
  )

  const form = useForm({
    defaultValues: {
      recipient: data.expand?.bill_to?.email || clientQuery.data?.email || ''
    },
    mode: 'all',
    resolver: zodResolver(schema)
  })

  useEffect(() => {
    if (clientQuery.data?.email) {
      form.setValue('recipient', clientQuery.data.email)
    }
  }, [clientQuery.data?.email, form])

  const isInvoice = type === 'invoice'

  return (
    <FormModal
      form={form}
      submissionConfig={{
        label: 'sendEmail',
        icon: 'tabler:send',
        handler: async values => {
          try {
            const blob = await generateDocumentPdfBlob(
              isInvoice
                ? {
                    type: 'invoice',
                    data: data as Invoice,
                    settings,
                    currencySymbol,
                    calculations
                  }
                : {
                    type: 'receipt',
                    data: data as Receipt,
                    settings,
                    currencySymbol,
                    calculations
                  }
            )

            const documentNumber = isInvoice
              ? (data as Invoice).invoice_number
              : (data as Receipt).receipt_number

            const file = new File([blob], `${documentNumber}.pdf`, {
              type: 'application/pdf'
            })

            if (isInvoice) {
              await forgeAPI.invoices.sendEmail
                .input({ id: data.id })
                .mutate({
                  recipient: values.recipient,
                  attachment: file
                })

              await queryClient.invalidateQueries({
                queryKey: forgeAPI.invoices.key
              })
            } else {
              await forgeAPI.receipts.sendEmail
                .input({ id: data.id })
                .mutate({
                  recipient: values.recipient,
                  attachment: file
                })

              await queryClient.invalidateQueries({
                queryKey: forgeAPI.receipts.key
              })
            }

            toast.success(t('toasts.emailSent'))
          } catch (error) {
            const detail = error instanceof Error ? error.message : ''
            const wrappedError = new Error(
              detail
                ? `${t('toasts.emailFailed')}: ${detail}`
                : t('toasts.emailFailed')
            ) as Error & { cause?: unknown }

            wrappedError.cause = error

            throw wrappedError
          }
        }
      }}
      uiConfig={{
        icon: 'tabler:mail',
        title: 'modals.sendEmail',
        namespace: 'apps.melvinchia3636$invoiceMaker',
        onClose
      }}
    >
      <TextField
        required
        control={form.control}
        icon="tabler:mail"
        inputMode="email"
        label="inputs.recipient"
        name="recipient"
        placeholder="client@example.com"
      />
    </FormModal>
  )
}
