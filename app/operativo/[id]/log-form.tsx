'use client'

import { useState, useRef } from 'react'
import { useRouter } from 'next/navigation'
import { Camera } from 'lucide-react'
import { toast } from 'sonner'
import { createClient } from '@/src/utils/supabase/client'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'

export default function LogForm({
  containerId,
  trackingId,
}: {
  containerId: string
  trackingId: string
}) {
  const [text, setText] = useState('')
  const [file, setFile] = useState<File | null>(null)
  const [loading, setLoading] = useState(false)
  const fileRef = useRef<HTMLInputElement>(null)
  const router = useRouter()
  const supabase = createClient()

  async function handleSubmit(e: React.FormEvent, capturedFile?: File) {
    e.preventDefault()
    const activeFile = capturedFile ?? file
    if (!text.trim() && !activeFile) return

    setLoading(true)
    try {
      const {
        data: { user },
      } = await supabase.auth.getUser()

      if (!user) throw new Error('No hay sesión activa')

      let content = text.trim()
      let type = 'texto'

      if (activeFile) {
        const ext = activeFile.name.split('.').pop()
        const path = `${containerId}/${Date.now()}.${ext}`

        const { error: uploadError } = await supabase.storage
          .from('container-media')
          .upload(path, activeFile)

        if (uploadError) throw uploadError

        const { data: urlData } = supabase.storage
          .from('container-media')
          .getPublicUrl(path)

        content = urlData.publicUrl
        type = 'media'
      }

      const { error: insertError } = await supabase.from('container_logs').insert({
        container_id: containerId,
        content,
        type,
        user_id: user.id,
      })

      if (insertError) throw insertError

      // Fire-and-forget — no bloqueamos la UI del operativo
      fetch('/api/notify-log', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ containerId, trackingId, content, type, userId: user.id }),
      }).catch(() => {
        // silencioso — la notificación es best-effort
      })

      toast.success('Mensaje enviado')
      setText('')
      setFile(null)
      if (fileRef.current) fileRef.current.value = ''
      router.refresh()
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Error al enviar')
    } finally {
      setLoading(false)
    }
  }

  return (
    <form
      onSubmit={handleSubmit}
      className="border-t border-gray-200 bg-white p-3 flex items-center gap-2"
    >
      <input
        ref={fileRef}
        type="file"
        accept="image/*,video/*"
        capture="environment"
        className="hidden"
        disabled={loading}
        onChange={(e) => {
          const picked = e.target.files?.[0] ?? null
          if (picked) {
            setFile(picked)
            handleSubmit(
              { preventDefault: () => {} } as React.FormEvent,
              picked,
            )
          }
        }}
      />
      <button
        type="button"
        onClick={() => fileRef.current?.click()}
        disabled={loading}
        className="p-2 rounded-lg text-gray-500 hover:bg-gray-100 disabled:opacity-50"
        aria-label="Adjuntar foto"
      >
        <Camera className="h-5 w-5" strokeWidth={1.5} />
      </button>
      <Input
        placeholder="Escribe un mensaje…"
        value={text}
        onChange={(e) => setText(e.target.value)}
        disabled={loading}
        className="flex-1"
      />
      <Button type="submit" size="sm" disabled={loading || (!text.trim() && !file)}>
        {loading ? '…' : 'Enviar'}
      </Button>
    </form>
  )
}
