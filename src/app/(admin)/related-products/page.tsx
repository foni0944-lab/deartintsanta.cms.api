import Link from 'next/link';
import { Plus } from 'lucide-react';
import EmptyState from '@/components/admin/EmptyState';
import RelatedProductsTable from './RelatedProductsTable';
import ApiToggleButton from '@/components/admin/ApiToggleButton';
import { getAllRelatedProducts } from '@/libs/supabase/queries/related-products.admin';
import { getApiConfigBySlug } from '@/libs/supabase/queries/content-api-configs';

export default async function RelatedProductsPage() {
  const [items, apiConfig] = await Promise.all([
    getAllRelatedProducts(),
    getApiConfigBySlug('related-products'),
  ]);

  return (
    <div>
      <div className="flex items-center justify-between mb-6">
        <div>
          <h1 className="text-xl sm:text-2xl font-bold text-gray-900 dark:text-gray-100">연관상품</h1>
          <p className="text-sm text-gray-400 mt-0.5">총 {items.length}건</p>
        </div>
        <div className="flex items-center gap-2">
          <ApiToggleButton config={apiConfig} />
          <Link
            href="/related-products/new"
            className="flex items-center gap-1.5 px-3 py-2 bg-black dark:bg-white text-white dark:text-black rounded-lg text-sm font-medium hover:opacity-80 transition-opacity"
          >
            <Plus size={15} />
            새로 등록
          </Link>
        </div>
      </div>

      {items.length === 0 ? (
        <EmptyState message="등록된 연관상품이 없습니다" />
      ) : (
        <RelatedProductsTable items={items} />
      )}
    </div>
  );
}
