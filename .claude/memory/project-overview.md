---
name: 프로젝트 개요
description: statkit.cms.api 기술 스택, 목적, 현재 구현 상태
type: project
---

# 프로젝트 개요

**statkit.cms.api**는 Supabase 인증이 완비된 Next.js 14 관리자 앱 스캐폴드다.

새 프로젝트마다 반복 구현하는 인증 레이어를 완성된 상태로 제공하여, 비즈니스 관리 기능만 추가하면 바로 서비스 가능한 상태를 목표로 한다.

## 기술 스택

| 항목 | 내용 |
|------|------|
| 프레임워크 | Next.js 14 (App Router) |
| 인증 | Supabase Auth (`@supabase/ssr`) — 이메일/비밀번호, Google OAuth, Kakao OAuth |
| 전역 상태 | Recoil |
| UI 컴포넌트 | shadcn/ui + Tailwind CSS v4 |
| 폼 관리 | react-hook-form + Zod |
| 데이터 패칭 | @tanstack/react-query + Axios |
| 토스트 알림 | Sonner |
| 배포 | Vercel (포트 3001) |

## 현재 구현 상태

- **완료**: 이메일/비밀번호 인증, Google/Kakao OAuth, 세션 갱신, 라우트 보호(미들웨어 + layout), profiles 트리거, 관리자 UI 스캐폴드, 프로필 편집 페이지, 다크 모드 (구조적 컴포넌트 전체), 테마 설정 페이지(`/settings`), 메인 컬러 블랙(#000) 적용
- **미구현**: 관리 대상 컨텐츠(유저/주문/견적/상품/포트폴리오 등 실데이터), 사용자 역할 변경 UI, 비밀번호 재설정, 아바타 Supabase Storage 실제 업로드
