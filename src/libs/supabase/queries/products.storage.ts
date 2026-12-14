import { createClient } from '@/libs/supabase/client';

export async function uploadProductFile(file: File, folder: string): Promise<string> {
  const supabase = createClient();
  const ext = file.name.split('.').pop();
  const path = `${folder}/${Date.now()}.${ext}`;
  const { data, error } = await supabase.storage.from('products').upload(path, file, { upsert: false });
  if (error) throw new Error(`파일 업로드 실패: ${error.message}`);
  const { data: { publicUrl } } = supabase.storage.from('products').getPublicUrl(data.path);
  return publicUrl;
}
