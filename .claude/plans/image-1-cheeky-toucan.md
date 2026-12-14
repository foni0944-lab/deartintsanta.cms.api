# 플랜: RichEditor에 폰트 크기·폰트 패밀리 드롭다운 추가

## Context
현재 `RichEditor` 툴바에는 Bold, Italic, Heading 등 기본 포맷팅만 있다.
게시물 작성 시 폰트 크기와 폰트 패밀리를 선택할 수 있도록 툴바에 드롭다운 두 개를 추가한다.

- **폰트 패밀리**: "SansSerifBookFLF", "Courier New"
- **폰트 크기**: Default, 8, 9, 10, 11, 12, 14, 16, 18, 24, 30, 36, 48, 60, 72, 96

---

## 수정 대상 파일

| 파일 | 작업 |
|------|------|
| `src/components/admin/RichEditor/index.tsx` | 메인 수정 (Extension 추가 + UI) |
| `src/app/globals.css` | `@font-face` + `font-size` CSS 스타일 추가 |

---

## 설치할 패키지

```bash
yarn add @tiptap/extension-text-style @tiptap/extension-font-family
```

- `@tiptap/extension-text-style` — 인라인 스타일(font-family, font-size 등)의 기반 Mark
- `@tiptap/extension-font-family` — TextStyle 위에서 동작하는 font-family 확장

> font-size는 TipTap 공식 패키지 없음 → `TextStyle` 속성 확장으로 직접 구현

---

## 구현 상세

### 1. 커스텀 FontSize Extension (RichEditor 내부 정의)

```typescript
import { Extension } from '@tiptap/core';

const FontSize = Extension.create({
  name: 'fontSize',
  addOptions: () => ({ types: ['textStyle'] }),
  addGlobalAttributes() {
    return [{
      types: this.options.types,
      attributes: {
        fontSize: {
          default: null,
          parseHTML: el => el.style.fontSize || null,
          renderHTML: attrs => attrs.fontSize
            ? { style: `font-size: ${attrs.fontSize}` }
            : {},
        },
      },
    }];
  },
  addCommands() {
    return {
      setFontSize: (size: string) => ({ chain }) =>
        chain().setMark('textStyle', { fontSize: size }).run(),
      unsetFontSize: () => ({ chain }) =>
        chain().setMark('textStyle', { fontSize: null }).removeEmptyTextStyle().run(),
    } as any;
  },
});
```

### 2. Editor Extensions 업데이트

```typescript
extensions: [
  StarterKit,
  Underline,
  TextStyle,           // 추가
  FontFamily,          // 추가
  FontSize,            // 추가 (커스텀)
  Placeholder.configure({ placeholder }),
  Link.configure({ openOnClick: false, HTMLAttributes: { rel: 'noopener noreferrer' } }),
]
```

### 3. ToolbarDropdown 컴포넌트 (RichEditor 내부 정의)

- 기존 `ToolbarButton`과 동일한 스타일 체계 사용
- `useState`로 open/close 관리
- `useRef` + `useEffect`로 바깥 클릭 시 닫기 처리
- 현재 선택값 표시 + ChevronDown 아이콘

```tsx
function ToolbarDropdown({ label, options, onSelect, title }: ToolbarDropdownProps) { ... }
```

### 4. 툴바 배치 순서

```
[Font Family ▼] [Font Size ▼] | B I U S | H1 H2 H3 | 리스트... | 링크...
```

폰트 컨트롤이 툴바 맨 앞에 위치 (이미지 #4 참조)

### 5. 폰트 패밀리 옵션

| 표시 이름 | font-family 값 |
|-----------|----------------|
| Default   | (unsetFontFamily) |
| SansSerifBookFLF | `'SansSerifBookFLF', sans-serif` |
| Courier New | `'Courier New', monospace` |

### 6. 폰트 크기 옵션

`Default` + `[8, 9, 10, 11, 12, 14, 16, 18, 24, 30, 36, 48, 60, 72, 96]`

적용 시: `editor.chain().focus().setFontSize('16px').run()`
초기화 시: `editor.chain().focus().unsetFontSize().run()`

현재 활성 폰트 크기 감지:
```typescript
editor.getAttributes('textStyle').fontSize?.replace('px', '') ?? 'Default'
```

---

## globals.css 수정

### @font-face 추가 (SansSerifBookFLF)

```css
@font-face {
  font-family: 'SansSerifBookFLF';
  src: url('/fonts/SansSerifBookFLF.woff2') format('woff2'),
       url('/fonts/SansSerifBookFLF.ttf') format('truetype');
  font-weight: normal;
  font-style: normal;
}
```

> **사전 조건**: 폰트 파일을 `/public/fonts/` 폴더에 배치해야 함

### font-family 적용 CSS

```css
.rich-editor-content span[style*="font-family"] { ... }  /* 브라우저 기본 처리됨 */
.rich-editor-content span[style*="font-size"] { ... }    /* 브라우저 기본 처리됨 */
```

TipTap이 `<span style="font-family:...">` 형태로 렌더링하므로 추가 CSS 불필요.
단, Tailwind의 reset이 override하지 않도록 확인 필요.

---

## 검증 방법

1. `yarn dev` 실행
2. 게시물 편집 화면에서 RichEditor 진입
3. 툴바 좌측 Font Family 드롭다운 → "SansSerifBookFLF" 또는 "Courier New" 선택 → 텍스트 렌더링 확인
4. Font Size 드롭다운 → 크기 선택 → 텍스트 크기 변경 확인
5. 현재 선택 위치에 따라 드롭다운 표시값이 변경되는지 확인 (예: 16px 텍스트에 커서 위치 시 "16" 표시)
6. `editor.getHTML()` 출력값에 `style="font-family:..."`, `style="font-size:..."` 포함 여부 확인
7. 저장 후 재편집 시 폰트 설정이 복원되는지 확인
