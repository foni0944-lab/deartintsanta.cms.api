'use client';

import { useState, useTransition, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { toggleApiConfigAction } from '@/app/(admin)/settings/actions';
import type { ContentApiConfig } from '@/libs/supabase/queries/content-api-configs';

interface ApiToggleButtonProps {
  config: ContentApiConfig | null;
}

export default function ApiToggleButton({ config }: ApiToggleButtonProps) {
  const router = useRouter();
  const [isPending, startTransition] = useTransition();
  const [optimistic, setOptimistic] = useState<boolean | null>(null);

  // router.refresh()는 Promise를 반환하지 않으므로, 서버 데이터가 실제로
  // 도착해 config prop이 바뀔 때 optimistic 상태를 해제한다.
  useEffect(() => {
    setOptimistic(null);
  }, [config?.is_enabled]);

  if (!config) return null;

  const isEnabled = optimistic ?? config.is_enabled;

  const handleToggle = () => {
    const next = !isEnabled;
    setOptimistic(next);
    startTransition(async () => {
      await toggleApiConfigAction(config.id, next);
      router.refresh();
    });
  };

  return (
    <button
      type="button"
      onClick={handleToggle}
      disabled={isPending}
      aria-label={`REST API ${isEnabled ? '비활성화' : '활성화'}`}
      className="flex items-center gap-2 px-3 py-2 rounded-lg border border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-800 hover:bg-gray-50 dark:hover:bg-gray-700 transition-colors disabled:opacity-50"
    >
      <span className="text-xs font-medium text-gray-500 dark:text-gray-400 whitespace-nowrap">
        REST API
      </span>
      {/* 토글 스위치 */}
      <div
        className={`relative inline-flex h-5 w-9 shrink-0 items-center rounded-full transition-colors ${
          isEnabled ? 'bg-black dark:bg-white' : 'bg-gray-200 dark:bg-gray-600'
        }`}
      >
        <span
          className={`inline-block h-3.5 w-3.5 rounded-full bg-white dark:bg-black shadow transform transition-transform ${
            isEnabled ? 'translate-x-[18px]' : 'translate-x-[3px]'
          }`}
        />
      </div>
    </button>
  );
}
