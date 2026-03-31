import { NextRequest } from 'next/server'
import { createClient } from '@/src/utils/supabase/server'
import { generateReportBuffer } from '@/src/lib/generate-report'

export async function GET(
  _request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const { id } = await params
  const supabase = await createClient()

  const { data: container } = await supabase
    .from('containers')
    .select('tracking_id')
    .eq('id', id)
    .single()

  if (!container) {
    return new Response('Contenedor no encontrado', { status: 404 })
  }

  const buffer = await generateReportBuffer(id)

  return new Response(buffer as unknown as BodyInit, {
    headers: {
      'Content-Type': 'application/pdf',
      'Content-Disposition': `attachment; filename="reporte-${container.tracking_id}.pdf"`,
    },
  })
}
