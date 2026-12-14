import { createAdminClient } from '@/libs/supabase/admin';
import type { RelatedProduct, RelatedProductFormInput } from '@/types/relatedProduct';

const TABLE = 'deartintsanta_related_products';
const UUID_REGEX = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

function assertValidUUID(id: string): void {
  if (!id || !UUID_REGEX.test(id)) throw new Error('유효하지 않은 연관상품 ID입니다.');
}

export async function getAllRelatedProducts(): Promise<RelatedProduct[]> {
  const supabase = createAdminClient();
  const { data, error } = await supabase
    .from(TABLE)
    .select('*')
    .order('sort_order', { ascending: true })
    .order('created_at', { ascending: false });
  if (error) {
    console.error('[getAllRelatedProducts]', error);
    throw new Error('연관상품 목록을 불러오지 못했습니다.');
  }
  return data ?? [];
}

export async function getRelatedProductByIdAdmin(id: string): Promise<RelatedProduct | null> {
  assertValidUUID(id);
  const supabase = createAdminClient();
  const { data, error } = await supabase
    .from(TABLE)
    .select('*')
    .eq('id', id)
    .single();
  if (error) {
    if (error.code === 'PGRST116') return null;
    console.error('[getRelatedProductByIdAdmin]', error);
    throw new Error('연관상품을 불러오지 못했습니다.');
  }
  return data;
}

export async function createRelatedProduct(input: RelatedProductFormInput): Promise<RelatedProduct> {
  const supabase = createAdminClient();
  const { data, error } = await supabase
    .from(TABLE)
    .insert({ images: input.images, link_url: input.link_url })
    .select()
    .single();
  if (error) {
    console.error('[createRelatedProduct]', error);
    throw new Error('연관상품 저장에 실패했습니다.');
  }
  return data;
}

export async function updateRelatedProduct(id: string, input: RelatedProductFormInput): Promise<RelatedProduct> {
  assertValidUUID(id);
  const supabase = createAdminClient();
  const { data, error } = await supabase
    .from(TABLE)
    .update({ images: input.images, link_url: input.link_url })
    .eq('id', id)
    .select()
    .single();
  if (error) {
    console.error('[updateRelatedProduct]', error);
    throw new Error('연관상품 수정에 실패했습니다.');
  }
  return data;
}

export async function deleteRelatedProduct(id: string): Promise<void> {
  assertValidUUID(id);
  const supabase = createAdminClient();
  const { error } = await supabase.from(TABLE).delete().eq('id', id);
  if (error) {
    console.error('[deleteRelatedProduct]', error);
    throw new Error('연관상품 삭제에 실패했습니다.');
  }
}

export async function updateRelatedProductsSortOrder(
  updates: { id: string; sort_order: number }[],
): Promise<void> {
  const supabase = createAdminClient();
  const { error } = await supabase.from(TABLE).upsert(updates, { onConflict: 'id' });
  if (error) {
    console.error('[updateRelatedProductsSortOrder]', error);
    throw new Error('순서 저장에 실패했습니다.');
  }
}
