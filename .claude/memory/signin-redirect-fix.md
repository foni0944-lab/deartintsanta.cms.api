# 로그인 리다이렉트 버그 수정 (커밋 6a39142)

## 증상

실서버에서 로그인 성공 후 "로그인 중..." 상태로 무한 고착. 로컬에서는 재현 안 됨.

## 원인

Next.js 14에서 `redirect()`는 `<form action={serverAction}>` 또는 `useFormState` 흐름에서만 클라이언트 런타임이 `x-action-redirect` 헤더를 처리한다. `await signInAction(...)` 형태의 **programmatic 호출**에서는 이 헤더가 무시되어 `redirect()`가 동작하지 않는다. 결과적으로 `result`가 `undefined`가 되어 `setPending(false)`가 절대 호출되지 않음.

## 올바른 패턴

**Server Action** → 쿠키 설정 + `{ success: true } | { error: string }` 반환만 담당. `redirect()` 절대 사용 금지.

**Client Component** → `router.replace('/users')`로 네비게이션 처리.

```ts
// actions.ts — redirect() 대신 success 반환
export async function signInAction(...): Promise<{ error: string } | { success: true }> {
  const validEmail = process.env.MOCK_EMAIL;   // ?? '' 폴백 금지 — 빈 문자열 인증 우회 방지
  const validPassword = process.env.MOCK_PASSWORD;

  if (!validEmail || !validPassword) {
    return { error: '이메일 또는 비밀번호가 올바르지 않습니다.' };
  }
  // ... 쿠키 설정 후
  return { success: true };
}
```

```tsx
// page.tsx — try/catch/finally + router.replace
const handleSubmit = async (e: React.FormEvent) => {
  e.preventDefault();
  setError('');        // 재시도 시 이전 에러 초기화
  setPending(true);
  try {
    const result = await signInAction(email, password);
    if ('error' in result) {
      setError(result.error);
    } else {
      router.replace('/users');  // push 아닌 replace — 뒤로가기 로그인 페이지 노출 방지
      return;
    }
  } catch {
    setError('일시적인 오류가 발생했습니다. 다시 시도해 주세요.');
  } finally {
    setPending(false);  // 성공/실패/예외 모든 경로에서 pending 보장 해제
  }
};
```

## 수정된 파일
- `src/app/sign/in/actions.ts`
- `src/app/sign/in/page.tsx`

## 추가: 미들웨어가 서버 액션 POST를 리다이렉트하면 Vercel에서 실패 (2026-12-14)

`src/middleware.ts`의 "로그인 상태에서 `/sign/in` → `/users`" 리다이렉트는 **GET에만** 적용한다 (`request.method === 'GET'`).

**Why:** 쿠키가 있는 상태에서 로그인 서버 액션(`POST /sign/in`)이 `/users`로 리다이렉트되면, Next 14.2가 액션을 다른 라우트로 내부 fetch 포워딩하다 Vercel에서 `failed to forward action response [TypeError: fetch failed]`로 실패한다. 화면에는 catch 문구 "일시적인 오류가 발생했습니다"만 보인다.

**How to apply:** 미들웨어에 페이지 이동용 리다이렉트를 추가할 때 서버 액션 POST가 걸리지 않게 메서드를 확인한다. 로그 경로가 `/sign/in`이 아니라 리다이렉트 대상(`/users`)으로 찍히는 것이 단서.
