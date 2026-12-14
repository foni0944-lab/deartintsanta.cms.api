'use client';

import { useRouter } from 'next/navigation';
import RelatedProductForm from '@/components/admin/RelatedProductForm';
import { createRelatedProductAction } from '../actions';
import type { RelatedProductFormInput } from '@/types/relatedProduct';

export default function NewRelatedProductForm() {
  const router = useRouter();

  const handleSubmit = async (input: RelatedProductFormInput) => {
    await createRelatedProductAction(input);
    router.push('/related-products');
  };

  return <RelatedProductForm onSubmit={handleSubmit} submitLabel="등록" />;
}
