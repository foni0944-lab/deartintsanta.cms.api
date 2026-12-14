import NewRelatedProductForm from './NewRelatedProductForm';

export default function NewRelatedProductPage() {
  return (
    <div>
      <div className="mb-6">
        <h1 className="text-xl sm:text-2xl font-bold text-gray-900 dark:text-gray-100">연관상품 등록</h1>
      </div>
      <NewRelatedProductForm />
    </div>
  );
}
