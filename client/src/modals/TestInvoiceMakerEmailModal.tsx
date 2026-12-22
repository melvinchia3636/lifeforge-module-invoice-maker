import { zodResolver } from '@hookform/resolvers/zod'
import { useMemo } from 'react'
import { useForm } from 'react-hook-form'
import z from 'zod'

import { useModuleTranslation } from '@lifeforge/localization'
import { FormModal, TextField, toast } from '@lifeforge/ui'

import { forgeAPI } from '@/manifest'

interface TestInvoiceMakerEmailModalProps {
  data: {
    defaultRecipient?: string
  }
  onClose: () => void
}

export default function TestInvoiceMakerEmailModal({
  data: { defaultRecipient },
  onClose
}: TestInvoiceMakerEmailModalProps) {
  const { t } = useModuleTranslation()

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

  const form = useForm({
    defaultValues: {
      recipient: defaultRecipient || ''
    },
    mode: 'all',
    resolver: zodResolver(schema)
  })

  return (
    <FormModal
      form={form}
      submissionConfig={{
        label: 'sendTestEmail',
        icon: 'tabler:send',
        handler: async values => {
          try {
            await forgeAPI.settings.sendTestEmail.mutate({
              recipient: values.recipient
            })

            toast.success(t('toasts.testEmailSent'))
          } catch (error) {
            const detail = error instanceof Error ? error.message : ''
            const wrappedError = new Error(
              detail
                ? `${t('toasts.testEmailFailed')}: ${detail}`
                : t('toasts.testEmailFailed')
            ) as Error & { cause?: unknown }

            wrappedError.cause = error

            throw wrappedError
          }
        }
      }}
      uiConfig={{
        icon: 'tabler:mail-forward',
        title: 'modals.testEmail',
        namespace: 'apps.melvinchia3636$invoiceMaker',
        onClose
      }}
    >
      <TextField
        required
        control={form.control}
        icon="tabler:mail"
        inputMode="email"
        label="inputs.testRecipient"
        name="recipient"
        placeholder="client@example.com"
      />
    </FormModal>
  )
}
