import { notFound } from 'next/navigation';
import EditRelatedProductForm from './EditRelatedProductForm';
import { getRelatedProductByIdAdmin } from '@/libs/supabase/queries/related-products.admin';

export default async function EditRelatedProductPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const item = await getRelatedProductByIdAdmin(id);
  if (!item) notFound();

  return (
    <div>
      <div className="mb-6">
        <h1 className="text-xl sm:text-2xl font-bold text-gray-900 dark:text-gray-100">연관상품 수정</h1>
        <p className="text-sm text-gray-400 mt-0.5">{new Date(item.created_at).toLocaleDateString('ko-KR')}</p>
      </div>
      <EditRelatedProductForm item={item} />
    </div>
  );
}
