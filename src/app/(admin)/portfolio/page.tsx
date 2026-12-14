import EmptyState from '@/components/admin/EmptyState';
import ApiToggleButton from '@/components/admin/ApiToggleButton';
import { getApiConfigBySlug } from '@/libs/supabase/queries/content-api-configs';

const MOCK_PORTFOLIO: unknown[] = [];

export default async function PortfolioPage() {
  const apiConfig = await getApiConfigBySlug('portfolio');

  return (
    <div>
      <div className="flex items-center justify-between mb-6">
        <h1 className="text-xl sm:text-2xl font-bold text-gray-900 dark:text-gray-100">포트폴리오</h1>
        <div className="flex items-center gap-2">
          <ApiToggleButton config={apiConfig} />
          <span className="text-sm text-gray-400">총 {MOCK_PORTFOLIO.length}건</span>
        </div>
      </div>
      {MOCK_PORTFOLIO.length === 0 ? (
        <EmptyState message="등록된 포트폴리오가 없습니다" />
      ) : null}
    </div>
  );
}
