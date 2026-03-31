import Link from 'next/link'
import { createClient } from '@/src/utils/supabase/server'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'

export default async function OperativoPage() {
  const supabase = await createClient()

  const { data: containers } = await supabase
    .from('containers')
    .select('id, tracking_id, created_at')
    .eq('status', 'en_proceso')
    .order('created_at', { ascending: false })

  return (
    <div className="max-w-2xl mx-auto space-y-4">
      <h2 className="text-sm font-semibold text-gray-700 uppercase tracking-[0.08em]">
        Contenedores en proceso
      </h2>

      {containers && containers.length > 0 ? (
        containers.map((container) => (
          <Link key={container.id} href={`/operativo/${container.id}`}>
            <Card className="hover:shadow-md transition-shadow cursor-pointer border-gray-100">
              <CardHeader className="py-4 px-5">
                <CardTitle className="text-sm font-semibold text-gray-900">
                  {container.tracking_id}
                </CardTitle>
              </CardHeader>
              <CardContent className="py-3 px-5">
                <p className="text-xs text-gray-500">
                  Creado:{' '}
                  {new Date(container.created_at).toLocaleDateString('es-MX', {
                    year: 'numeric',
                    month: 'short',
                    day: 'numeric',
                  })}
                </p>
              </CardContent>
            </Card>
          </Link>
        ))
      ) : (
        <p className="text-sm text-gray-500 text-center py-10">
          No hay contenedores en proceso.
        </p>
      )}
    </div>
  )
}
