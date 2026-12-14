import { createClient } from '@/libs/supabase/client';

export async function uploadPostImage(file: File, folder: string): Promise<string> {
  const supabase = createClient();
  const ext = file.name.split('.').pop();
  const path = `${folder}/${Date.now()}_${Math.random().toString(36).slice(2)}.${ext}`;
  const { data, error } = await supabase.storage.from('posts').upload(path, file, { upsert: false });
  if (error) throw new Error(`이미지 업로드 실패: ${error.message}`);
  const { data: { publicUrl } } = supabase.storage.from('posts').getPublicUrl(data.path);
  return publicUrl;
}
