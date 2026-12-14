import UserCard from '@/components/admin/UserCard';
import EmptyState from '@/components/admin/EmptyState';
import ApiToggleButton from '@/components/admin/ApiToggleButton';
import { getApiConfigBySlug } from '@/libs/supabase/queries/content-api-configs';
import { getAllUsers } from '@/libs/supabase/queries/users.admin';

export default async function UsersPage() {
  const [users, apiConfig] = await Promise.all([
    getAllUsers(),
    getApiConfigBySlug('users'),
  ]);

  return (
    <div>
      <div className="flex items-center justify-between mb-6">
        <h1 className="text-xl sm:text-2xl font-bold text-gray-900 dark:text-gray-100">유저 관리</h1>
        <div className="flex items-center gap-2">
          <ApiToggleButton config={apiConfig} />
          <span className="text-sm text-gray-400">총 {users.length}명</span>
        </div>
      </div>
      {users.length === 0 ? (
        <EmptyState message="등록된 유저가 없습니다" />
      ) : (
        <div className="flex flex-col gap-2">
          {users.map((user) => (
            <UserCard
              key={user.id}
              user={{
                id: user.id,
                email: user.email,
                role: user.role,
                joinedAt: new Date(user.created_at).toLocaleDateString('ko-KR'),
              }}
            />
          ))}
        </div>
      )}
    </div>
  );
}
