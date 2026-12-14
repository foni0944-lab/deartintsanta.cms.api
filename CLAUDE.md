# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

> 상세 내용은 `.claude/memory/` 디렉토리의 각 파일을 참조한다.

## 빠른 참조

| 주제 | 파일 |
|------|------|
| 프로젝트 개요 · 기술 스택 | [`.claude/memory/project-overview.md`](.claude/memory/project-overview.md) |
| 인증 레이어 · Recoil · Supabase 클라이언트 | [`.claude/memory/architecture.md`](.claude/memory/architecture.md) |
| **Supabase 쿼리 작성 규칙 (절대 규칙)** | [`.claude/memory/data-access-rules.md`](.claude/memory/data-access-rules.md) |
| yarn 전용 · 명령어 · 환경변수 · 스키마 | [`.claude/memory/dev-setup.md`](.claude/memory/dev-setup.md) |
| isMock 패턴 · Recoil 번들링 함정 · 사이드바 패턴 | [`.claude/memory/conversation-insights.md`](.claude/memory/conversation-insights.md) |

## 핵심 규칙 요약

- **패키지 매니저**: `yarn`만 사용. `npm` 절대 금지.
- **Supabase 쿼리**: `src/libs/supabase/queries/` 파일에서만 작성. 컴포넌트·페이지에 인라인 쿼리 금지.
- **Recoil 상태 접근**: atoms 직접 구독 금지. `useAuth()` / `useUser()` 훅 사용.
- **shadcn utils 경로**: `@/libs/utils` (`@/lib/utils` 아님).
- **목 인증**: `profile.id === 'mock-user-id'` 체크 후 Supabase 호출 건너뜀.
