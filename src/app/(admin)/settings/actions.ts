'use server';

import { toggleApiConfig } from '@/libs/supabase/queries/content-api-configs';

export async function toggleApiConfigAction(id: string, isEnabled: boolean): Promise<void> {
  await toggleApiConfig(id, isEnabled);
}
