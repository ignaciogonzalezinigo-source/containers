'use client'

import { useState } from 'react'
import { Trash2 } from 'lucide-react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { deleteContainer } from './actions'

export default function DeleteContainerButton({ id }: { id: string }) {
  const [loading, setLoading] = useState(false)

  async function handleDelete() {
    if (!confirm('¿Eliminar este contenedor y todos sus registros?')) return
    setLoading(true)
    try {
      const formData = new FormData()
      formData.set('id', id)
      const result = await deleteContainer(formData)
      if (result.error) {
        toast.error(result.error)
      } else {
        toast.success('Contenedor eliminado.')
      }
    } finally {
      setLoading(false)
    }
  }

  return (
    <Button
      size="sm"
      variant="outline"
      className="h-7 px-2 text-red-600 hover:text-red-700 hover:bg-red-50 border-red-200"
      onClick={handleDelete}
      disabled={loading}
    >
      <Trash2 className="h-3.5 w-3.5" strokeWidth={1.5} />
    </Button>
  )
}
