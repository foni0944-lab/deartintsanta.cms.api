'use server';

// 이 파일에는 뮤테이션(쓰기) Server Action만 정의한다.
// 읽기 함수(getAllRelatedProducts, getRelatedProductByIdAdmin)는 Server Component에서 queries/related-products.admin.ts를 직접 import한다.

import sharp from 'sharp';
import { cookies } from 'next/headers';
import {
  createRelatedProduct,
  updateRelatedProduct,
  deleteRelatedProduct,
  updateRelatedProductsSortOrder,
} from '@/libs/supabase/queries/related-products.admin';
import { createAdminClient } from '@/libs/supabase/admin';
import type { RelatedProduct, RelatedProductFormInput } from '@/types/relatedProduct';

const ALLOWED_MIME = new Set(['image/jpeg', 'image/png', 'image/webp']);
const MAX_BYTES = 20 * 1024 * 1024; // 20 MB

function assertAuthenticated() {
  const cookieStore = cookies();
  if (cookieStore.get('mock-auth')?.value !== 'true') {
    throw new Error('인증되지 않은 요청입니다.');
  }
}

export async function uploadRelatedProductImageAction(formData: FormData): Promise<string> {
  assertAuthenticated();
  const file = formData.get('file');
  if (!(file instanceof File)) throw new Error('파일이 전달되지 않았습니다.');
  if (!ALLOWED_MIME.has(file.type)) throw new Error('jpg, png, webp 파일만 허용됩니다.');
  if (file.size > MAX_BYTES) throw new Error('파일 크기는 20MB 이하여야 합니다.');

  const supabase = createAdminClient();
  const bytes = await file.arrayBuffer();
  const webpBuffer = await sharp(Buffer.from(bytes)).webp({ quality: 85 }).toBuffer();
  const path = `related-products/${Date.now()}_${crypto.randomUUID().replace(/-/g, '')}.webp`;
  const { data, error } = await supabase.storage
    .from('products')
    .upload(path, webpBuffer, { contentType: 'image/webp', upsert: false });
  if (error) throw new Error(`이미지 업로드 실패: ${error.message}`);
  const { data: { publicUrl } } = supabase.storage.from('products').getPublicUrl(data.path);
  return publicUrl;
}

export async function createRelatedProductAction(input: RelatedProductFormInput): Promise<RelatedProduct> {
  assertAuthenticated();
  return createRelatedProduct(input);
}

export async function updateRelatedProductAction(id: string, input: RelatedProductFormInput): Promise<RelatedProduct> {
  assertAuthenticated();
  return updateRelatedProduct(id, input);
}

export async function deleteRelatedProductAction(id: string): Promise<void> {
  assertAuthenticated();
  return deleteRelatedProduct(id);
}

export async function updateRelatedProductsSortOrderAction(
  updates: { id: string; sort_order: number }[],
): Promise<void> {
  assertAuthenticated();
  return updateRelatedProductsSortOrder(updates);
}
