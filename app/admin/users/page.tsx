import { createClient } from '@/src/utils/supabase/server'
import { updateUserRole } from './actions'
import { Button } from '@/components/ui/button'
import AvatarUploadButton from '../avatar-upload-button'

const ROLES = ['admin', 'operativo'] as const

export default async function AdminUsersPage() {
  const supabase = await createClient()

  const { data: profiles } = await supabase
    .from('profiles')
    .select('id, role, avatar_url, created_at')
    .order('created_at', { ascending: false })

  return (
    <div className="space-y-6">
      <h2 className="text-sm font-semibold text-gray-700">Usuarios</h2>
      <div className="bg-white rounded-xl border border-gray-100 shadow-sm overflow-hidden">
        <table className="w-full text-sm">
          <thead className="bg-gray-50 border-b border-gray-200">
            <tr>
              <th className="px-4 py-3 text-left font-medium text-gray-600">Avatar</th>
              <th className="px-4 py-3 text-left font-medium text-gray-600">ID de Usuario</th>
              <th className="px-4 py-3 text-left font-medium text-gray-600">Rol Actual</th>
              <th className="px-4 py-3 text-left font-medium text-gray-600">Cambiar Rol</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-gray-100">
            {profiles && profiles.length > 0 ? (
              profiles.map((profile) => (
                <tr key={profile.id}>
                  <td className="px-4 py-3">
                    <AvatarUploadButton
                      userId={profile.id}
                      currentAvatarUrl={profile.avatar_url}
                    />
                  </td>
                  <td className="px-4 py-3 font-mono text-xs text-gray-500">
                    {profile.id.slice(0, 8)}…
                  </td>
                  <td className="px-4 py-3">
                    <span
                      className={`inline-flex items-center px-2 py-0.5 rounded-full text-xs font-medium ${
                        profile.role === 'admin'
                          ? 'bg-[#001A33]/8 text-[#001A33]'
                          : profile.role === 'operativo'
                          ? 'bg-blue-100 text-blue-800'
                          : 'bg-gray-100 text-gray-600'
                      }`}
                    >
                      {profile.role ?? 'sin rol'}
                    </span>
                  </td>
                  <td className="px-4 py-3">
                    <form action={updateUserRole} className="flex items-center gap-2">
                      <input type="hidden" name="user_id" value={profile.id} />
                      <select
                        name="role"
                        defaultValue={profile.role ?? ''}
                        className="text-xs border border-gray-200 rounded-lg px-2 py-1 bg-white text-gray-700 focus:outline-none focus:ring-1 focus:ring-[#001A33]"
                      >
                        {ROLES.map((r) => (
                          <option key={r} value={r}>
                            {r}
                          </option>
                        ))}
                      </select>
                      <Button type="submit" size="sm" variant="outline">
                        Guardar
                      </Button>
                    </form>
                  </td>
                </tr>
              ))
            ) : (
              <tr>
                <td colSpan={4} className="px-4 py-10 text-center text-gray-400 text-sm">
                  No hay usuarios registrados.
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>
    </div>
  )
}
