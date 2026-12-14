#!/bin/bash
set -e

cd /Users/mac/Documents/work/GospelFix/deartintsanta.cms.api

echo "=== Git 상태 확인 ==="
git status
echo ""
echo "=== 현재 브랜치 ==="
git branch --show-current
echo ""
echo "=== 최근 커밋 ==="
git log --oneline -5
echo ""

echo "=== 전체 파일 스테이징 (DS_Store 제외) ==="
git add -A
echo ""

echo "=== 스테이징된 파일 목록 ==="
git diff --cached --name-only
echo ""

echo "=== 커밋 실행 ==="
git commit -m "$(cat <<'EOF'
feat: 프로젝트 초기 소스코드 및 Supabase 쿼리 레이어 최적화

- Storage 업로드 로직을 products.storage.ts 쿼리 레이어로 분리
- ProductForm 컴포넌트에서 인라인 createClient 제거, uploadProductFile 사용
- Next.js 15 호환 params 타입 수정 (Promise<{ id: string }> 래핑)
- products.server.ts: createAdminClient → createClient(server anon) 교체
- posts.admin.ts, products.admin.ts: updateSortOrder N+1 쿼리 → upsert 배치 전환
- .gitignore에 .DS_Store 항목 추가

Co-Authored-By: Claude Haiku 4.5 <noreply@anthropic.com>
EOF
)"

echo ""
echo "=== 원격 저장소 푸시 ==="
BRANCH=$(git branch --show-current)
if git ls-remote --exit-code --heads origin "$BRANCH" > /dev/null 2>&1; then
  git push
else
  git push -u origin "$BRANCH"
fi

echo ""
echo "=== 완료 ==="
git log --oneline -1
