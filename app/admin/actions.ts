'use server'

import { revalidatePath } from 'next/cache'
import { createClient } from '@/src/utils/supabase/server'

export async function createContainer(formData: FormData) {
  const trackingId = (formData.get('tracking_id') as string | null)?.trim()

  if (!trackingId) {
    return { error: 'El Tracking ID es requerido.' }
  }

  const supabase = await createClient()

  const { data: existing } = await supabase
    .from('containers')
    .select('id')
    .eq('tracking_id', trackingId)
    .maybeSingle()

  if (existing) {
    return { error: `Ya existe un contenedor con el ID "${trackingId}".` }
  }

  const { error: insertError } = await supabase.from('containers').insert({
    tracking_id: trackingId,
    status: 'en_proceso',
  })

  if (insertError) {
    return { error: insertError.message }
  }

  revalidatePath('/admin')
  return { error: null }
}

export async function updateContainer(formData: FormData) {
  const id = (formData.get('id') as string | null)?.trim()
  const trackingId = (formData.get('tracking_id') as string | null)?.trim()

  if (!id || !trackingId) {
    return { error: 'Datos incompletos.' }
  }

  const supabase = await createClient()

  const { data: existing } = await supabase
    .from('containers')
    .select('id')
    .eq('tracking_id', trackingId)
    .neq('id', id)
    .maybeSingle()

  if (existing) {
    return { error: `Ya existe un contenedor con el ID "${trackingId}".` }
  }

  const { error: updateError } = await supabase
    .from('containers')
    .update({ tracking_id: trackingId })
    .eq('id', id)

  if (updateError) {
    return { error: updateError.message }
  }

  revalidatePath('/admin')
  return { error: null }
}

export async function deleteContainer(formData: FormData) {
  const id = (formData.get('id') as string | null)?.trim()

  if (!id) return { error: 'ID requerido.' }

  const supabase = await createClient()

  const { error: deleteError } = await supabase
    .from('containers')
    .delete()
    .eq('id', id)

  if (deleteError) {
    return { error: deleteError.message }
  }

  revalidatePath('/admin')
  return { error: null }
}
