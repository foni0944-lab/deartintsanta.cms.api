# 게시물 복제(Duplicate) 기능 구현 계획

## Context

드롭다운 메뉴의 "링크 복사" 항목을 "복사"로 이름을 바꾸고,
기능을 URL 클립보드 복사 → **해당 게시물 데이터를 그대로 복제하여 바로 아래 행에 삽입**으로 변경한다.

---

## 변경 파일

| 파일 | 변경 내용 |
|------|-----------|
| `src/app/(admin)/blog/actions.ts` | `duplicatePostAction` 추가 |
| `src/app/(admin)/blog/BlogTable.tsx` | 라벨·핸들러 교체 |

---

## 구현 상세

### 1. `actions.ts` — `duplicatePostAction` 추가

```typescript
export async function duplicatePostAction(id: string): Promise<Post> {
  const original = await getPostByIdAdmin(id);   // 기존 queries 함수 재사용
  if (!original) throw new Error('게시물을 찾을 수 없습니다.');

  return createPost(                              // 기존 queries 함수 재사용
    { content: original.content ?? '', images: original.images, status: original.status },
    original.status,
  );
}
```

- `getPostByIdAdmin` / `createPost` 모두 `posts.admin.ts`에 이미 존재 → 새 쿼리 함수 불필요
- `published_at` / `author_id` / `sort_order` 은 복제 시 제외 (createPost 내부 로직이 처리)
- status는 원본과 동일하게 복사

---

### 2. `BlogTable.tsx` — 핸들러 교체

**제거**: `handleCopyLink` 함수, `Copy` 아이콘 import

**추가**: `handleDuplicate` 함수

```typescript
const handleDuplicate = async (post: Post) => {
  setOpenMenuId(null);
  try {
    // ① 서버에 복제 요청
    const newPost = await duplicatePostAction(post.id);

    // ② 클라이언트 items 상태에 원본 바로 아래 삽입
    const index = items.findIndex(p => p.id === post.id);
    const newItems = [...items];
    newItems.splice(index + 1, 0, newPost);

    // ③ 새 순서를 서버에 반영 (sort_order 1-based 재할당)
    await updatePostsSortOrderAction(
      newItems.map((p, i) => ({ id: p.id, sort_order: i + 1 })),
    );

    // ④ 서버 상태 동기화
    router.refresh();
  } catch {
    alert('복제에 실패했습니다.');
  }
};
```

**드롭다운 항목 변경**

| Before | After |
|--------|-------|
| `<Copy />` 링크 복사 | `<Copy />` 복사 |
| `onClick={() => handleCopyLink(post.id)}` | `onClick={() => handleDuplicate(post)}` |

> `Copy` 아이콘은 lucide-react 기존 import 유지 (의미상 "복제" 아이콘으로 적합)

---

## 동작 흐름

```
사용자 "복사" 클릭
  → duplicatePostAction(id)        # 새 Post row 생성 (DB)
  → items 배열에 index+1 삽입       # 클라이언트 낙관적 UI
  → updatePostsSortOrderAction()   # sort_order 서버 반영
  → router.refresh()               # 서버 상태 동기화
```

---

## 검증

1. 게시물 목록에서 "⋮" → "복사" 클릭
2. 원본 바로 아래에 동일한 이미지·상태를 가진 새 행이 삽입되는지 확인
3. 페이지 새로고침 후에도 순서가 유지되는지 확인
4. 드래그-드롭 순서 변경이 복제 행에도 정상 작동하는지 확인
