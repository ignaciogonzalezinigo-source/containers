import { notFound } from 'next/navigation'
import { createClient } from '@/src/utils/supabase/server'
import LogForm from './log-form'

const VIDEO_EXTENSIONS = ['mp4', 'mov', 'avi', 'webm', 'mkv']

function isVideo(url: string) {
  const ext = url.split('.').pop()?.split('?')[0]?.toLowerCase()
  return ext ? VIDEO_EXTENSIONS.includes(ext) : false
}

type LogProfile = { role: string | null; avatar_url: string | null } | null

export default async function ContainerChatPage({
  params,
}: {
  params: Promise<{ id: string }>
}) {
  const { id } = await params
  const supabase = await createClient()

  const { data: container } = await supabase
    .from('containers')
    .select('id, tracking_id, status')
    .eq('id', id)
    .single()

  if (!container) notFound()

  const { data: logs } = await supabase
    .from('container_logs')
    .select('id, type, content, created_at, profiles(role, avatar_url)')
    .eq('container_id', id)
    .order('created_at', { ascending: true })

  return (
    <div className="max-w-2xl mx-auto flex flex-col h-[calc(100vh-64px)]">
      {/* Header */}
      <div className="bg-white border-b border-gray-200 px-4 py-2 shadow-sm">
        <p className="font-bold text-[#002147]">{container.tracking_id}</p>
        <p className="text-xs text-gray-500 capitalize">{container.status}</p>
      </div>

      {/* Log history */}
      <div className="flex-1 overflow-y-auto p-4 space-y-3 bg-gray-50">
        {logs && logs.length > 0 ? (
          logs.map((log) => {
            const profile = log.profiles as LogProfile
            return (
              <div
                key={log.id}
                className="bg-white rounded-xl shadow-sm border border-gray-100 p-3 max-w-sm"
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
                    <div className="h-5 w-5 rounded-full bg-[#002147]/10 flex items-center justify-center">
                      <span className="text-[9px] font-bold text-[#002147]">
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
          <p className="text-sm text-gray-400 text-center py-10">Sin mensajes aún.</p>
        )}
      </div>

      {/* Form */}
      <LogForm containerId={id} trackingId={container.tracking_id} />
    </div>
  )
}
