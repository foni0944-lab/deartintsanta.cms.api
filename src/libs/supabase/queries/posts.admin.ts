import { createAdminClient } from '@/libs/supabase/admin';
import type { Post, PostFormInput, PostStatus } from '@/types/post';

const TABLE = 'deartintsanta_posts';
const UUID_REGEX = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

function assertValidUUID(id: string): void {
  if (!id || !UUID_REGEX.test(id)) throw new Error('유효하지 않은 포스트 ID입니다.');
}

export async function getAllPosts(): Promise<Post[]> {
  const supabase = createAdminClient();
  const { data, error } = await supabase
    .from(TABLE)
    .select('*')
    .order('sort_order', { ascending: true, nullsFirst: false })
    .order('created_at', { ascending: false });
  if (error) {
    console.error('[getAllPosts]', error);
    throw new Error('포스트 목록을 불러오지 못했습니다.');
  }
  return data ?? [];
}

export async function updatePostsSortOrder(
  updates: { id: string; sort_order: number }[],
): Promise<void> {
  const supabase = createAdminClient();
  const { error } = await supabase.from(TABLE).upsert(updates, { onConflict: 'id' });
  if (error) {
    console.error('[updatePostsSortOrder]', error);
    throw new Error('순서 저장에 실패했습니다.');
  }
}

export async function getPostByIdAdmin(id: string): Promise<Post | null> {
  assertValidUUID(id);
  const supabase = createAdminClient();
  const { data, error } = await supabase
    .from(TABLE)
    .select('*')
    .eq('id', id)
    .single();
  if (error) {
    if (error.code === 'PGRST116') return null;
    console.error('[getPostByIdAdmin]', error);
    throw new Error('포스트를 불러오지 못했습니다.');
  }
  return data;
}

export async function createPost(input: PostFormInput, status: PostStatus): Promise<Post> {
  const supabase = createAdminClient();
  const { data, error } = await supabase
    .from(TABLE)
    .insert({
      content: input.content,
      images: input.images,
      status,
      published_at: status === 'published' ? new Date().toISOString() : null,
    })
    .select()
    .single();
  if (error) {
    console.error('[createPost]', error);
    throw new Error('포스트 저장에 실패했습니다.');
  }
  return data;
}

export async function updatePost(id: string, input: PostFormInput, status: PostStatus): Promise<Post> {
  assertValidUUID(id);
  const supabase = createAdminClient();
  const payload: Record<string, unknown> = {
    content: input.content,
    images: input.images,
    status,
  };

  if (status === 'published') {
    const { data: current, error: fetchError } = await supabase
      .from(TABLE)
      .select('status, published_at')
      .eq('id', id)
      .single();
    if (fetchError) {
      console.error('[updatePost] pre-fetch failed', fetchError);
      throw new Error('포스트 정보를 확인하지 못했습니다.');
    }
    // draft → published 최초 전환 시에만 published_at 설정
    if (current.status !== 'published' && !current.published_at) {
      payload.published_at = new Date().toISOString();
    }
  }

  const { data, error } = await supabase
    .from(TABLE)
    .update(payload)
    .eq('id', id)
    .select()
    .single();
  if (error) {
    console.error('[updatePost]', error);
    throw new Error('포스트 수정에 실패했습니다.');
  }
  return data;
}

export async function deletePost(id: string): Promise<void> {
  assertValidUUID(id);
  const supabase = createAdminClient();
  const { error } = await supabase.from(TABLE).delete().eq('id', id);
  if (error) {
    console.error('[deletePost]', error);
    throw new Error('포스트 삭제에 실패했습니다.');
  }
}
