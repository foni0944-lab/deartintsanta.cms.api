import EmptyState from '@/components/admin/EmptyState';
import ApiToggleButton from '@/components/admin/ApiToggleButton';
import { getApiConfigBySlug } from '@/libs/supabase/queries/content-api-configs';

const MOCK_QUOTES: unknown[] = [];

export default async function QuotesPage() {
  const apiConfig = await getApiConfigBySlug('quotes');

  return (
    <div>
      <div className="flex items-center justify-between mb-6">
        <h1 className="text-xl sm:text-2xl font-bold text-gray-900 dark:text-gray-100">견적 신청</h1>
        <div className="flex items-center gap-2">
          <ApiToggleButton config={apiConfig} />
          <span className="text-sm text-gray-400">총 {MOCK_QUOTES.length}건</span>
        </div>
      </div>
      {MOCK_QUOTES.length === 0 ? (
        <EmptyState message="접수된 견적 신청이 없습니다" />
      ) : null}
    </div>
  );
}
