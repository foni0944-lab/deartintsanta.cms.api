import { createAdminClient } from '@/libs/supabase/admin';

const TABLE = 'deartintsanta_users';

export interface DeartintsantaUser {
  id: string;
  email: string;
  full_name: string | null;
  role: '일반' | '관리자';
  created_at: string;
  updated_at: string;
}

export async function getAllUsers(): Promise<DeartintsantaUser[]> {
  const supabase = createAdminClient();
  const { data, error } = await supabase
    .from(TABLE)
    .select('*')
    .order('created_at', { ascending: false });
  if (error) {
    console.error('[getAllUsers]', error);
    throw new Error('유저 목록을 불러오지 못했습니다.');
  }
  return (data ?? []) as DeartintsantaUser[];
}

export async function deleteUser(id: string): Promise<void> {
  const supabase = createAdminClient();
  const { error } = await supabase.from(TABLE).delete().eq('id', id);
  if (error) {
    console.error('[deleteUser]', error);
    throw new Error('유저 삭제에 실패했습니다.');
  }
}
