---
name: RichEditor 폰트 로딩 방식 (Google Fonts CDN vs self-host)
description: RichEditor 폰트 패밀리 드롭다운에 웹폰트를 추가할 때 CDN 대신 self-host를 우선 검토해야 하는 이유 (2026-07-23 리뷰)
type: project
---

`src/components/admin/RichEditor/index.tsx`의 `FONT_FAMILIES`는 TipTap `FontFamily` extension이 저장하는 리터럴 CSS 문자열(예: `'Inter', sans-serif`)을 값으로 쓴다.

**배경:** next/font/google을 쓰면 생성되는 font-family명이 해시 처리되어 TipTap이 DB에 저장하는 리터럴 문자열과 이름이 일치하지 않는다. 그래서 2026-07-23에 Inter 폰트를 추가할 때 `next/font` 대신 `src/app/layout.tsx`의 루트 `<head>`에 Google Fonts CDN `<link rel="stylesheet">`를 직접 넣는 방식을 택했다.

**문제점 (2026-07-23 리뷰에서 Major로 지적):**
- 루트 레이아웃에 넣으면 RichEditor를 쓰지 않는 모든 관리자 페이지(로그인 화면 포함, 인증 전)에서도 Google로 요청이 나가 IP가 노출됨 (GDPR류 프라이버시 이슈, CSP 없음).
- `globals.css`에는 이미 `SansSerifBookFLF`를 `/public/fonts/`에서 `@font-face`로 self-host하는 패턴이 존재하는데, Inter만 다른 방식(외부 CDN)을 쓰는 것은 코드베이스 내 불일치.

**How to apply:** 앞으로 RichEditor 폰트 드롭다운에 웹폰트를 추가할 때는 next/font가 아니라 **self-host `@font-face`**(SansSerifBookFLF와 동일 패턴)를 1순위로 검토할 것. Google Fonts CDN 직접 링크는 self-host가 불가능한 특수 상황에서만 차선책으로 고려하고, 그 경우에도 루트 레이아웃이 아니라 RichEditor가 실제로 마운트되는 라우트 세그먼트로 스코프를 좁힐 것을 권장.

관련: [[project_scaffold_context]], [[project_security_patterns]]
