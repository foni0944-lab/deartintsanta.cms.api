import { createAdminClient } from '@/libs/supabase/admin';
import type { Product, ProductFormInput, ProductStatus } from '@/types/product';

const UUID_REGEX = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

function assertValidUUID(id: string): void {
  if (!id || !UUID_REGEX.test(id)) throw new Error('유효하지 않은 상품 ID입니다.');
}

function toPayload(input: ProductFormInput, status: ProductStatus) {
  const isFree = input.price_type === 'free';
  return {
    slug: input.slug,
    name: input.name,
    description: input.description || null,
    category: input.category || null,
    thumbnail_url: input.thumbnail_url || null,
    demo_url: input.demo_url || null,
    includes: input.includes || null,
    file_path: input.file_path || null,
    price_type: input.price_type,
    base_price: isFree ? 0 : input.base_price,
    options: isFree ? [] : input.options,
    status,
    is_active: status === 'active',
  };
}

export async function getAllProducts(): Promise<Product[]> {
  const supabase = createAdminClient();
  const { data, error } = await supabase
    .from('products')
    .select('*')
    .order('sort_order', { ascending: true, nullsFirst: false })
    .order('created_at', { ascending: false });
  if (error) {
    console.error('[getAllProducts]', error);
    throw new Error('상품 목록을 불러오지 못했습니다.');
  }
  return data ?? [];
}

export async function getProductByIdAdmin(id: string): Promise<Product | null> {
  assertValidUUID(id);
  const supabase = createAdminClient();
  const { data, error } = await supabase
    .from('products')
    .select('*')
    .eq('id', id)
    .single();
  if (error) {
    if (error.code === 'PGRST116') return null;
    console.error('[getProductByIdAdmin]', error);
    throw new Error('상품을 불러오지 못했습니다.');
  }
  return data;
}

export async function createProduct(input: ProductFormInput, status: ProductStatus): Promise<Product> {
  const supabase = createAdminClient();
  const { data, error } = await supabase
    .from('products')
    .insert(toPayload(input, status))
    .select()
    .single();
  if (error) {
    console.error('[createProduct]', error);
    throw new Error('상품 저장에 실패했습니다.');
  }
  return data;
}

export async function updateProduct(id: string, input: ProductFormInput, status: ProductStatus): Promise<Product> {
  assertValidUUID(id);
  const supabase = createAdminClient();
  const { data, error } = await supabase
    .from('products')
    .update(toPayload(input, status))
    .eq('id', id)
    .select()
    .single();
  if (error) {
    console.error('[updateProduct]', error);
    throw new Error('상품 수정에 실패했습니다.');
  }
  return data;
}

export async function deleteProduct(id: string): Promise<void> {
  assertValidUUID(id);
  const supabase = createAdminClient();
  const { error } = await supabase.from('products').delete().eq('id', id);
  if (error) {
    console.error('[deleteProduct]', error);
    throw new Error('상품 삭제에 실패했습니다.');
  }
}

export async function updateProductsSortOrder(
  updates: { id: string; sort_order: number }[],
): Promise<void> {
  const supabase = createAdminClient();
  const { error } = await supabase.from('products').upsert(updates, { onConflict: 'id' });
  if (error) {
    console.error('[updateProductsSortOrder]', error);
    throw new Error('순서 저장에 실패했습니다.');
  }
}
