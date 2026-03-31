import { NextRequest, NextResponse } from 'next/server'
import { Resend } from 'resend'
import { createClient } from '@/src/utils/supabase/server'

const resend = new Resend(process.env.RESEND_API_KEY)

export async function POST(request: NextRequest) {
  try {
    const { containerId, trackingId, content, type, userId } = await request.json()

    if (!containerId || !content || !userId) {
      return NextResponse.json({ error: 'Missing fields' }, { status: 400 })
    }

    const supabase = await createClient()
    const { data: profile } = await supabase
      .from('profiles')
      .select('role, avatar_url')
      .eq('id', userId)
      .single()

    const operativoLabel = profile?.role ?? 'operativo'
    const appUrl = process.env.NEXT_PUBLIC_APP_URL ?? ''
    const logoUrl = `${appUrl}/logo.png`
    const containerUrl = `${appUrl}/admin/${containerId}`

    const contentPreview =
      type === 'texto'
        ? content.length > 200
          ? content.slice(0, 200) + '…'
          : content
        : null

    const isMedia = type === 'media'

    const html = `<!DOCTYPE html>
<html lang="es">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
</head>
<body style="margin:0;padding:0;background:#f4f6f9;font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',sans-serif;">
  <table width="100%" cellpadding="0" cellspacing="0" style="background:#f4f6f9;padding:32px 16px;">
    <tr>
      <td align="center">
        <table width="560" cellpadding="0" cellspacing="0" style="background:#ffffff;border-radius:16px;overflow:hidden;box-shadow:0 4px 24px rgba(0,33,71,0.10);">

          <!-- Header -->
          <tr>
            <td style="background:#002147;padding:24px 32px;text-align:center;">
              <img src="${logoUrl}" alt="Rich Marine Containers" width="64" height="64"
                style="border-radius:50%;object-fit:cover;margin-bottom:12px;display:block;margin-left:auto;margin-right:auto;" />
              <p style="margin:0;color:#ffffff;font-size:11px;font-weight:700;letter-spacing:4px;text-transform:uppercase;">
                Rich Marine Containers
              </p>
            </td>
          </tr>

          <!-- Body -->
          <tr>
            <td style="padding:32px;">
              <p style="margin:0 0 8px;font-size:13px;color:#6b7280;text-transform:uppercase;letter-spacing:1px;font-weight:600;">
                Nuevo registro de actividad
              </p>
              <h2 style="margin:0 0 24px;font-size:22px;color:#002147;font-weight:700;">
                Contenedor ${trackingId ?? containerId}
              </h2>

              <!-- Info cards -->
              <table width="100%" cellpadding="0" cellspacing="0" style="margin-bottom:24px;">
                <tr>
                  <td width="48%" style="background:#f8fafc;border-radius:10px;padding:14px 16px;border:1px solid #e5e7eb;">
                    <p style="margin:0 0 4px;font-size:10px;color:#9ca3af;text-transform:uppercase;letter-spacing:1px;font-weight:600;">
                      Operativo
                    </p>
                    <p style="margin:0;font-size:14px;color:#002147;font-weight:600;text-transform:capitalize;">
                      ${operativoLabel}
                    </p>
                  </td>
                  <td width="4%"></td>
                  <td width="48%" style="background:#f8fafc;border-radius:10px;padding:14px 16px;border:1px solid #e5e7eb;">
                    <p style="margin:0 0 4px;font-size:10px;color:#9ca3af;text-transform:uppercase;letter-spacing:1px;font-weight:600;">
                      Tipo
                    </p>
                    <p style="margin:0;font-size:14px;color:#002147;font-weight:600;">
                      ${isMedia ? 'Foto / Archivo' : 'Mensaje de texto'}
                    </p>
                  </td>
                </tr>
              </table>

              ${
                contentPreview
                  ? `<!-- Message preview -->
              <div style="background:#f0f4ff;border-left:4px solid #002147;border-radius:0 10px 10px 0;padding:16px 20px;margin-bottom:24px;">
                <p style="margin:0 0 6px;font-size:10px;color:#6b7280;text-transform:uppercase;letter-spacing:1px;font-weight:600;">Mensaje</p>
                <p style="margin:0;font-size:15px;color:#1f2937;line-height:1.6;white-space:pre-wrap;">${contentPreview}</p>
              </div>`
                  : `<!-- Media notice -->
              <div style="background:#fef9ec;border-left:4px solid #d97706;border-radius:0 10px 10px 0;padding:16px 20px;margin-bottom:24px;">
                <p style="margin:0;font-size:14px;color:#92400e;">
                  Se adjuntó una <strong>foto o archivo multimedia</strong>. Accede al panel para verlo.
                </p>
              </div>`
              }

              <!-- CTA -->
              <table width="100%" cellpadding="0" cellspacing="0">
                <tr>
                  <td align="center">
                    <a href="${containerUrl}"
                      style="display:inline-block;background:#002147;color:#ffffff;text-decoration:none;font-size:14px;font-weight:600;padding:14px 32px;border-radius:10px;letter-spacing:0.5px;">
                      Ver en el panel →
                    </a>
                  </td>
                </tr>
              </table>
            </td>
          </tr>

          <!-- Footer -->
          <tr>
            <td style="background:#f8fafc;border-top:1px solid #e5e7eb;padding:16px 32px;text-align:center;">
              <p style="margin:0;font-size:11px;color:#9ca3af;">
                Rich Marine Containers · Sistema de Gestión
              </p>
            </td>
          </tr>

        </table>
      </td>
    </tr>
  </table>
</body>
</html>`

    await resend.emails.send({
      from: process.env.RESEND_FROM_EMAIL ?? 'onboarding@resend.dev',
      to: process.env.ADMIN_NOTIFICATION_EMAIL!,
      subject: `[Rich Marine] Nuevo registro en ${trackingId ?? containerId}`,
      html,
    })

    return NextResponse.json({ ok: true })
  } catch (err) {
    console.error('[notify-log]', err)
    return NextResponse.json({ error: 'Failed to send notification' }, { status: 500 })
  }
}
