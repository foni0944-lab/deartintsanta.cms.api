'use server';

// 이 파일에는 뮤테이션(쓰기) Server Action만 정의한다.
// 읽기 함수(getAllPosts, getPostByIdAdmin)는 Server Component에서 queries/posts.admin.ts를 직접 import한다.

import sharp from 'sharp';
import { cookies } from 'next/headers';
import {
  createPost,
  updatePost,
  deletePost,
  updatePostsSortOrder,
  getPostByIdAdmin,
} from '@/libs/supabase/queries/posts.admin';
import { createAdminClient } from '@/libs/supabase/admin';
import type { Post, PostFormInput, PostStatus } from '@/types/post';

const ALLOWED_MIME = new Set(['image/jpeg', 'image/png', 'image/webp']);
const MAX_BYTES = 20 * 1024 * 1024; // 20 MB

function assertAuthenticated() {
  const cookieStore = cookies();
  if (cookieStore.get('mock-auth')?.value !== 'true') {
    throw new Error('인증되지 않은 요청입니다.');
  }
}

export async function uploadPostImageAction(formData: FormData): Promise<string> {
  assertAuthenticated();
  const file = formData.get('file');
  if (!(file instanceof File)) throw new Error('파일이 전달되지 않았습니다.');
  if (!ALLOWED_MIME.has(file.type)) throw new Error('jpg, png, webp 파일만 허용됩니다.');
  if (file.size > MAX_BYTES) throw new Error('파일 크기는 20MB 이하여야 합니다.');

  const rawFolder = (formData.get('folder') as string | null) ?? 'gallery';
  const folder = /^[a-zA-Z0-9_-]+$/.test(rawFolder) ? rawFolder : 'gallery';

  const supabase = createAdminClient();
  const bytes = await file.arrayBuffer();
  const webpBuffer = await sharp(Buffer.from(bytes)).webp({ quality: 85 }).toBuffer();
  const path = `${folder}/${Date.now()}_${crypto.randomUUID().replace(/-/g, '')}.webp`;
  const { data, error } = await supabase.storage
    .from('posts')
    .upload(path, webpBuffer, { contentType: 'image/webp', upsert: false });
  if (error) throw new Error(`이미지 업로드 실패: ${error.message}`);
  const { data: { publicUrl } } = supabase.storage.from('posts').getPublicUrl(data.path);
  return publicUrl;
}

export async function createPostAction(input: PostFormInput, status: PostStatus): Promise<Post> {
  assertAuthenticated();
  return createPost(input, status);
}

export async function updatePostAction(id: string, input: PostFormInput, status: PostStatus): Promise<Post> {
  assertAuthenticated();
  return updatePost(id, input, status);
}

export async function deletePostAction(id: string): Promise<void> {
  assertAuthenticated();
  return deletePost(id);
}

export async function updatePostsSortOrderAction(
  updates: { id: string; sort_order: number }[],
): Promise<void> {
  assertAuthenticated();
  return updatePostsSortOrder(updates);
}

export async function duplicatePostAction(id: string): Promise<Post> {
  assertAuthenticated();
  const original = await getPostByIdAdmin(id);
  if (!original) throw new Error('게시물을 찾을 수 없습니다.');
  return createPost(
    { content: original.content ?? '', images: original.images, status: original.status },
    original.status,
  );
}
