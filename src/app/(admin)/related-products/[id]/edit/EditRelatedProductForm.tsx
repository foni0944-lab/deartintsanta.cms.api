'use client';

import { useRouter } from 'next/navigation';
import RelatedProductForm from '@/components/admin/RelatedProductForm';
import { updateRelatedProductAction } from '../../actions';
import type { RelatedProduct, RelatedProductFormInput } from '@/types/relatedProduct';

export default function EditRelatedProductForm({ item }: { item: RelatedProduct }) {
  const router = useRouter();

  const handleSubmit = async (input: RelatedProductFormInput) => {
    await updateRelatedProductAction(item.id, input);
    router.push('/related-products');
  };

  const initialValues: Partial<RelatedProductFormInput> = {
    images: item.images ?? [],
    link_url: item.link_url ?? '',
  };

  return <RelatedProductForm initialValues={initialValues} onSubmit={handleSubmit} submitLabel="수정 완료" />;
}
