import { eq } from 'drizzle-orm'
import { createSelectSchema } from 'drizzle-orm/zod'
import z from 'zod'

import { sendInvoiceMakerMail } from '../mail'
import forge from '../forge'
import { invoiceMakerSettings } from '../schema.drizzle'

const settingsDto = createSelectSchema(invoiceMakerSettings)
  .omit({
    smtp_password: true
  })
  .extend({
    smtp_password_configured: z.boolean()
  })

const settingsInputDto = z.object({
  company_name: z.string().optional(),
  company_address: z.string().optional(),
  company_reg_no: z.string().optional(),
  company_email: z.string().optional(),
  company_tel_no: z.string().optional(),
  issuer_name: z.string().optional(),
  designation: z.string().optional(),
  default_payment_terms: z.string().optional(),
  default_notes: z.string().optional(),
  default_tax_rate: z.number().optional(),
  bank_name: z.string().optional(),
  bank_account: z.string().optional(),
  bank_account_name: z.string().optional(),
  currency: z.string().optional(),
  currency_symbol: z.string().optional(),
  invoice_prefix: z.string().optional(),
  next_invoice_number: z.number().optional(),
  receipt_prefix: z.string().optional(),
  next_receipt_number: z.number().optional(),
  smtp_host: z.string().optional(),
  smtp_port: z.number().int().min(1).max(65535).optional(),
  smtp_secure: z.boolean().optional(),
  smtp_username: z.string().optional(),
  smtp_password: z.string().optional(),
  smtp_from_name: z.string().optional(),
  smtp_from_email: z.string().optional()
})

const DEFAULT_SETTINGS = {
  company_name: '',
  company_address: '',
  company_reg_no: '',
  company_email: '',
  company_tel_no: '',
  issuer_name: '',
  designation: '',
  default_payment_terms: 'Net 30',
  default_notes: '',
  default_tax_rate: 0,
  bank_name: '',
  bank_account: '',
  bank_account_name: '',
  currency: 'MYR',
  currency_symbol: 'RM',
  invoice_prefix: '',
  next_invoice_number: 1,
  receipt_prefix: 'REC-',
  next_receipt_number: 1,
  smtp_host: '',
  smtp_port: 587,
  smtp_secure: false,
  smtp_username: '',
  smtp_password: '',
  smtp_from_name: '',
  smtp_from_email: ''
}

function serializeSettings(
  settings: typeof invoiceMakerSettings.$inferSelect
) {
  const { smtp_password, ...rest } = settings

  return {
    ...rest,
    smtp_password_configured: Boolean(smtp_password)
  }
}

export const get = forge
  .query({
    description: 'Get invoice maker settings',
    output: {
      OK: settingsDto
    }
  })
  .callback(async ({ db, response }) => {
    const existing = await db.query.settings.findFirst()

    if (existing) {
      return response.ok(serializeSettings(existing))
    }

    const [created] = await db
      .insert(invoiceMakerSettings)
      .values(DEFAULT_SETTINGS)
      .returning()

    if (!created) {
      return response.badRequest('Failed to create settings')
    }

    return response.ok(serializeSettings(created))
  })

export const update = forge
  .mutation({
    description: 'Update invoice maker settings',
    input: {
      body: settingsInputDto
    },
    media: {
      default_logo: {
        optional: true
      }
    },
    output: {
      OK: settingsDto
    }
  })
  .callback(
    async ({
      db,
      body,
      media: { default_logo },
      core: { storage, crypto },
      response
    }) => {
      const logoUpdate: { default_logo?: string } = {}

      if (default_logo === 'removed') {
        logoUpdate.default_logo = ''
      } else if (default_logo && typeof default_logo !== 'string') {
        const ref = await storage.save({ file: default_logo })

        logoUpdate.default_logo = ref?.key ?? ''
      }

      const { smtp_password, ...settingsData } = body
      const passwordUpdate: { smtp_password?: string } = {}

      if (smtp_password) {
        passwordUpdate.smtp_password = crypto.encrypt(
          smtp_password,
          process.env.MASTER_KEY!
        )
      }

      const existing = await db.query.settings.findFirst()

      if (!existing) {
        const [created] = await db
          .insert(invoiceMakerSettings)
          .values({
            ...DEFAULT_SETTINGS,
            ...settingsData,
            ...logoUpdate,
            ...passwordUpdate
          })
          .returning()

        if (!created) {
          return response.badRequest('Failed to create settings')
        }

        return response.ok(serializeSettings(created))
      }

      const [updated] = await db
        .update(invoiceMakerSettings)
        .set({
          ...settingsData,
          ...logoUpdate,
          ...passwordUpdate,
          updated: new Date()
        })
        .where(eq(invoiceMakerSettings.id, existing.id))
        .returning()

      if (!updated) {
        return response.notFound()
      }

      return response.ok(serializeSettings(updated))
    }
  )

export const sendTestEmail = forge
  .mutation({
    description: 'Send a test email using saved SMTP settings',
    input: {
      body: z.object({
        recipient: z.string().email()
      })
    },
    output: {
      NO_CONTENT: true
    }
  })
  .callback(async ({ db, body: { recipient }, core: { crypto }, response }) => {
    const settings = await db.query.settings.findFirst()

    if (!settings) {
      return response.badRequest('Settings not found')
    }

    const smtpPassword = settings.smtp_password
      ? crypto.decrypt(settings.smtp_password, process.env.MASTER_KEY!)
      : ''

    await sendInvoiceMakerMail({
      settings,
      smtpPassword,
      to: recipient,
      subject: 'Invoice Maker Email Test',
      text: 'This is a test email sent from Invoice Maker.'
    })

    return response.noContent()
  })
