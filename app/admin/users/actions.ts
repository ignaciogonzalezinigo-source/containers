'use server'

import { revalidatePath } from 'next/cache'
import { createClient } from '@/src/utils/supabase/server'

export async function updateUserRole(formData: FormData): Promise<void> {
  const userId = formData.get('user_id') as string | null
  const role = formData.get('role') as string | null

  if (!userId || !role) return
  if (!['admin', 'operativo'].includes(role)) return

  const supabase = await createClient()
  await supabase.from('profiles').update({ role }).eq('id', userId)

  revalidatePath('/admin/users')
}

export async function updateUserAvatar(userId: string, avatarUrl: string): Promise<void> {
  const supabase = await createClient()
  await supabase.from('profiles').update({ avatar_url: avatarUrl }).eq('id', userId)
  revalidatePath('/admin/users')
}
