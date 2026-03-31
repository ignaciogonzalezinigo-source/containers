import { notFound, redirect } from 'next/navigation'
import { revalidatePath } from 'next/cache'
import { createClient } from '@/src/utils/supabase/server'
import { generateReportBuffer } from '@/src/lib/generate-report'
import { Resend } from 'resend'
import { Button } from '@/components/ui/button'

const VIDEO_EXTENSIONS = ['mp4', 'mov', 'avi', 'webm', 'mkv']

function isVideo(url: string) {
  const ext = url.split('.').pop()?.split('?')[0]?.toLowerCase()
  return ext ? VIDEO_EXTENSIONS.includes(ext) : false
}

type LogProfile = { role: string | null; avatar_url: string | null } | null

export default async function AdminContainerPage({
  params,
}: {
  params: Promise<{ id: string }>
}) {
  const { id } = await params
  const supabase = await createClient()

  const { data: container } = await supabase
    .from('containers')
    .select('id, tracking_id, status, is_supervised')
    .eq('id', id)
    .single()

  if (!container) notFound()

  const { data: logs } = await supabase
    .from('container_logs')
    .select('id, type, content, created_at, profiles(role, avatar_url)')
    .eq('container_id', id)
    .order('created_at', { ascending: true })

  async function markSupervised() {
    'use server'
    const client = await createClient()
    await client.from('containers').update({ is_supervised: true }).eq('id', id)
    revalidatePath(`/admin/${id}`)
  }

  async function finalizeOperation() {
    'use server'
    const client = await createClient()

    // 1. Update container status
    await client
      .from('containers')
      .update({ status: 'completado', is_supervised: true })
      .eq('id', id)

    // 2. Generate PDF and send email (best-effort — don't block on failure)
    try {
      const { data: cont } = await client
        .from('containers')
        .select('tracking_id')
        .eq('id', id)
        .single()

      const trackingId = cont?.tracking_id ?? id
      const buffer = await generateReportBuffer(id)

      const appUrl = process.env.NEXT_PUBLIC_APP_URL ?? ''
      const resend = new Resend(process.env.RESEND_API_KEY)

      await resend.emails.send({
        from: process.env.RESEND_FROM_EMAIL ?? 'onboarding@resend.dev',
        to: process.env.ADMIN_NOTIFICATION_EMAIL!,
        subject: `[Rich Marine] Operación completada — ${trackingId}`,
        html: `<!DOCTYPE html>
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
              <img src="${appUrl}/logo.png" alt="Rich Marine Containers" width="64" height="64"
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
                Operación finalizada
              </p>
              <h2 style="margin:0 0 24px;font-size:22px;color:#002147;font-weight:700;">
                Contenedor ${trackingId}
              </h2>
              <div style="background:#ecfdf5;border-left:4px solid #059669;border-radius:0 10px 10px 0;padding:16px 20px;margin-bottom:24px;">
                <p style="margin:0;font-size:14px;color:#065f46;line-height:1.6;">
                  La operación ha sido <strong>completada y supervisada</strong>. El reporte técnico completo se adjunta a este correo en formato PDF.
                </p>
              </div>
              <!-- CTA -->
              <table width="100%" cellpadding="0" cellspacing="0">
                <tr>
                  <td align="center">
                    <a href="${appUrl}/admin/${id}"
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
</html>`,
        attachments: [
          {
            filename: `reporte-${trackingId}.pdf`,
            content: buffer,
          },
        ],
      })
    } catch {
      // Email/PDF failure is non-blocking — operation is already marked completado
    }

    revalidatePath('/admin')
    revalidatePath(`/admin/${id}`)
    redirect('/admin')
  }

  const isCompleted = container.status === 'completado'

  return (
    <div className="max-w-2xl mx-auto space-y-4">
      {/* Container info + actions */}
      <div className="bg-white rounded-xl border border-gray-100 shadow-sm p-6">
        <div className="flex items-start justify-between">
          <div>
            <p className="text-xs font-semibold text-gray-400 uppercase tracking-wide">
              Tracking ID
            </p>
            <p className="font-bold text-lg text-[#001A33]">{container.tracking_id}</p>
            <p className="text-xs text-gray-500 mt-1 capitalize">
              Estado: {container.status ?? 'sin estado'}
            </p>
            <p className="text-xs mt-1">
              {container.is_supervised ? (
                <span className="text-green-600 font-medium">✓ Supervisado</span>
              ) : (
                <span className="text-gray-400">Sin supervisar</span>
              )}
            </p>
          </div>

          <div className="flex items-center gap-2">
            <a href={`/api/containers/${id}/report`} download>
              <Button type="button" size="sm" variant="outline">
                Descargar PDF
              </Button>
            </a>
            {!isCompleted && (
              <>
                {!container.is_supervised && (
                  <form action={markSupervised}>
                    <Button type="submit" size="sm" variant="outline">
                      Marcar como Supervisado
                    </Button>
                  </form>
                )}
                <form action={finalizeOperation}>
                  <Button
                    type="submit"
                    size="sm"
                    className="bg-[#001A33] hover:bg-[#002147] text-white"
                    disabled={!container.is_supervised}
                    title={
                      !container.is_supervised
                        ? 'Primero marca el contenedor como supervisado'
                        : undefined
                    }
                  >
                    Finalizar Operación
                  </Button>
                </form>
              </>
            )}
          </div>
        </div>
      </div>

      {/* Log history */}
      <div className="space-y-3">
        <h3 className="text-sm font-semibold text-gray-700">Historial de registros</h3>
        {logs && logs.length > 0 ? (
          logs.map((log) => {
            const profile = log.profiles as LogProfile
            return (
              <div
                key={log.id}
                className="bg-white rounded-xl border border-gray-100 shadow-sm p-4"
              >
                {log.type === 'texto' ? (
                  <p className="text-sm text-gray-800 whitespace-pre-wrap">{log.content}</p>
                ) : isVideo(log.content) ? (
                  <video
                    src={log.content}
                    controls
                    className="rounded-lg max-w-full max-h-64"
                  />
                ) : (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img
                    src={log.content}
                    alt="media"
                    className="rounded-lg max-w-full max-h-64 object-contain"
                  />
                )}
                <div className="flex items-center gap-2 mt-2">
                  {profile?.avatar_url ? (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img
                      src={profile.avatar_url}
                      alt="avatar"
                      className="h-5 w-5 rounded-full object-cover"
                    />
                  ) : (
                    <div className="h-5 w-5 rounded-full bg-[#001A33]/8 flex items-center justify-center">
                      <span className="text-[9px] font-bold text-[#001A33]">
                        {(profile?.role?.[0] ?? 'U').toUpperCase()}
                      </span>
                    </div>
                  )}
                  <p className="text-xs text-gray-400">
                    <span className="capitalize font-medium text-gray-500">
                      {profile?.role ?? 'usuario'}
                    </span>
                    {' · '}
                    {new Date(log.created_at).toLocaleTimeString('es-MX', {
                      hour: '2-digit',
                      minute: '2-digit',
                    })}
                  </p>
                </div>
              </div>
            )
          })
        ) : (
          <p className="text-sm text-gray-400 text-center py-10">Sin registros aún.</p>
        )}
      </div>
    </div>
  )
}
