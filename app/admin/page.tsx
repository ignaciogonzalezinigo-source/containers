import Link from 'next/link'
import { createClient } from '@/src/utils/supabase/server'
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table'
import CreateContainerDialog from './create-container-dialog'
import EditContainerDialog from './edit-container-dialog'
import DeleteContainerButton from './delete-container-button'

function StatusBadge({ status }: { status: string | null }) {
  if (status === 'en_proceso') {
    return (
      <span className="inline-flex items-center px-2 py-0.5 rounded-full text-xs font-medium bg-amber-100 text-amber-800">
        En proceso
      </span>
    )
  }
  if (status === 'completado') {
    return (
      <span className="inline-flex items-center px-2 py-0.5 rounded-full text-xs font-medium bg-green-100 text-green-800">
        Completado
      </span>
    )
  }
  return (
    <span className="inline-flex items-center px-2 py-0.5 rounded-full text-xs font-medium bg-gray-100 text-gray-600">
      {status ?? 'Sin estado'}
    </span>
  )
}

export default async function AdminPage({
  searchParams,
}: {
  searchParams: Promise<{ q?: string; status?: string; date?: string }>
}) {
  const { q, status, date } = await searchParams
  const supabase = await createClient()

  // Dashboard counts
  const { data: allContainers } = await supabase
    .from('containers')
    .select('status, is_supervised')

  const countEnProceso = allContainers?.filter((c) => c.status === 'en_proceso').length ?? 0
  const countSupervisados = allContainers?.filter((c) => c.is_supervised).length ?? 0
  const countCompletados = allContainers?.filter((c) => c.status === 'completado').length ?? 0

  // Filtered query
  let query = supabase
    .from('containers')
    .select('id, tracking_id, status, created_at')
    .order('created_at', { ascending: false })

  if (q?.trim()) {
    query = query.ilike('tracking_id', `%${q.trim()}%`)
  }
  if (status && status !== 'all') {
    query = query.eq('status', status)
  }
  if (date) {
    query = query
      .gte('created_at', `${date}T00:00:00`)
      .lte('created_at', `${date}T23:59:59`)
  }

  const { data: containers } = await query

  return (
    <div className="space-y-6">
      {/* Dashboard */}
      <div className="grid grid-cols-3 gap-4">
        <div className="bg-white rounded-xl border border-gray-100 shadow-sm p-6">
          <p className="text-[10px] font-semibold text-amber-600 uppercase tracking-[0.12em]">En Proceso</p>
          <p className="text-4xl font-bold text-[#001A33] mt-2">{countEnProceso}</p>
        </div>
        <div className="bg-white rounded-xl border border-gray-100 shadow-sm p-6">
          <p className="text-[10px] font-semibold text-blue-600 uppercase tracking-[0.12em]">Supervisados</p>
          <p className="text-4xl font-bold text-[#001A33] mt-2">{countSupervisados}</p>
        </div>
        <div className="bg-white rounded-xl border border-gray-100 shadow-sm p-6">
          <p className="text-[10px] font-semibold text-green-600 uppercase tracking-[0.12em]">Completados</p>
          <p className="text-4xl font-bold text-[#001A33] mt-2">{countCompletados}</p>
        </div>
      </div>

      <div className="flex items-center justify-between">
        <h2 className="text-sm font-semibold text-gray-700">Contenedores</h2>
        <CreateContainerDialog />
      </div>

      {/* Filters */}
      <form method="GET" className="flex flex-wrap items-center gap-2">
        <input
          type="text"
          name="q"
          defaultValue={q ?? ''}
          placeholder="Buscar por Tracking ID…"
          className="text-sm border border-gray-200 rounded-lg px-3 py-1.5 bg-white text-gray-700 focus:outline-none focus:ring-1 focus:ring-[#001A33] w-52"
        />
        <select
          name="status"
          defaultValue={status ?? 'all'}
          className="text-sm border border-gray-200 rounded-lg px-3 py-1.5 bg-white text-gray-700 focus:outline-none focus:ring-1 focus:ring-[#001A33]"
        >
          <option value="all">Todos los estados</option>
          <option value="en_proceso">En proceso</option>
          <option value="completado">Completado</option>
        </select>
        <input
          type="date"
          name="date"
          defaultValue={date ?? ''}
          className="text-sm border border-gray-200 rounded-lg px-3 py-1.5 bg-white text-gray-700 focus:outline-none focus:ring-1 focus:ring-[#001A33]"
        />
        <button
          type="submit"
          className="text-sm border border-gray-200 rounded-lg px-3 py-1.5 bg-white text-gray-700 hover:bg-gray-50 transition-colors"
        >
          Filtrar
        </button>
        {(q || (status && status !== 'all') || date) && (
          <Link
            href="/admin"
            className="text-sm text-gray-400 hover:text-gray-600"
          >
            Limpiar
          </Link>
        )}
      </form>

      <div className="bg-white rounded-xl border border-gray-100 shadow-sm overflow-hidden">
        <Table>
          <TableHeader>
            <TableRow className="bg-gray-50">
              <TableHead>Tracking ID</TableHead>
              <TableHead>Estado</TableHead>
              <TableHead>Fecha</TableHead>
              <TableHead className="text-right">Acciones</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {containers && containers.length > 0 ? (
              containers.map((container) => (
                <TableRow key={container.id}>
                  <TableCell>
                    <Link
                      href={`/admin/${container.id}`}
                      className="font-medium text-[#001A33] hover:text-blue-700"
                    >
                      {container.tracking_id}
                    </Link>
                  </TableCell>
                  <TableCell>
                    <StatusBadge status={container.status} />
                  </TableCell>
                  <TableCell className="text-gray-500 text-xs">
                    {new Date(container.created_at).toLocaleDateString('es-MX', {
                      year: 'numeric',
                      month: 'short',
                      day: 'numeric',
                    })}
                  </TableCell>
                  <TableCell className="text-right">
                    <div className="flex items-center justify-end gap-1">
                      <EditContainerDialog
                        id={container.id}
                        currentTrackingId={container.tracking_id}
                      />
                      <DeleteContainerButton id={container.id} />
                    </div>
                  </TableCell>
                </TableRow>
              ))
            ) : (
              <TableRow>
                <TableCell colSpan={4} className="text-center text-gray-500 py-10">
                  No hay contenedores registrados.
                </TableCell>
              </TableRow>
            )}
          </TableBody>
        </Table>
      </div>
    </div>
  )
}
