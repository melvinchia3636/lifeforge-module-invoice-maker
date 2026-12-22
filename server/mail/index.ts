import nodemailer from 'nodemailer'

import { ClientError } from '@lifeforge/server-utils'

import type { invoiceMakerSettings } from '../schema.drizzle'

type Settings = typeof invoiceMakerSettings.$inferSelect

export async function sendInvoiceMakerMail({
  settings,
  smtpPassword,
  to,
  subject,
  text,
  html,
  attachment
}: {
  settings: Settings
  smtpPassword: string
  to: string
  subject: string
  text: string
  html?: string
  attachment?: {
    filename: string
    content: Buffer
  }
}): Promise<void> {
  if (!settings.smtp_host || !settings.smtp_from_email) {
    throw new ClientError('Email sending is not configured in Settings')
  }

  const transporter = nodemailer.createTransport({
    host: settings.smtp_host,
    port: settings.smtp_port,
    secure: settings.smtp_secure,
    ...(settings.smtp_username
      ? {
          auth: {
            user: settings.smtp_username,
            pass: smtpPassword
          }
        }
      : {})
  })

  try {
    await transporter.sendMail({
      from: settings.smtp_from_name
        ? `${settings.smtp_from_name} <${settings.smtp_from_email}>`
        : settings.smtp_from_email,
      to,
      subject,
      text,
      html,
      attachments: attachment
        ? [
            {
              filename: attachment.filename,
              content: attachment.content,
              contentType: 'application/pdf'
            }
          ]
        : []
    })
  } catch (error) {
    const message = error instanceof Error ? error.message : 'Failed to send email'

    if (
      message.includes('wrong version number') ||
      message.includes('tls_validate_record_header')
    ) {
      throw new ClientError(
        'SMTP TLS handshake failed. Disable "Use Secure Connection" for port 587 (STARTTLS), or enable it for port 465 (implicit TLS).'
      )
    }

    throw new ClientError(message)
  } finally {
    transporter.close()
  }
}
