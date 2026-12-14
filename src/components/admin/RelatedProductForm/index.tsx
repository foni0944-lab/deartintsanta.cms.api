'use client';

import { useState, useRef, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { X, Plus } from 'lucide-react';
import {
  DndContext,
  closestCenter,
  PointerSensor,
  TouchSensor,
  useSensor,
  useSensors,
} from '@dnd-kit/core';
import type { DragEndEvent } from '@dnd-kit/core';
import {
  SortableContext,
  rectSortingStrategy,
  useSortable,
  arrayMove,
} from '@dnd-kit/sortable';
import { CSS } from '@dnd-kit/utilities';
import { uploadRelatedProductImageAction } from '@/app/(admin)/related-products/actions';
import type { RelatedProductFormInput } from '@/types/relatedProduct';

interface RelatedProductFormProps {
  initialValues?: Partial<RelatedProductFormInput>;
  onSubmit: (input: RelatedProductFormInput) => Promise<void>;
  submitLabel?: string;
}

const INPUT_CLASS =
  'w-full px-3 py-2.5 border border-gray-200 dark:border-gray-700 rounded-lg bg-white dark:bg-gray-900 text-gray-900 dark:text-gray-100 placeholder-gray-400 focus:outline-none focus:ring-2 focus:ring-black dark:focus:ring-white text-sm';

type RawImageItem =
  | { kind: 'url'; url: string }
  | { kind: 'file'; file: File; preview: string };
type GalleryItem = RawImageItem & { id: string };

function previewOf(item: GalleryItem): string {
  return item.kind === 'url' ? item.url : item.preview;
}

async function resolveUrl(item: GalleryItem): Promise<string> {
  if (item.kind === 'url') return item.url;
  const fd = new FormData();
  fd.append('file', item.file);
  return uploadRelatedProductImageAction(fd);
}

function SortableImageItem({
  item,
  index,
  onRemove,
}: {
  item: GalleryItem;
  index: number;
  onRemove: () => void;
}) {
  const {
    attributes,
    listeners,
    setNodeRef,
    transform,
    transition,
    isDragging,
  } = useSortable({ id: item.id });

  return (
    <div
      ref={setNodeRef}
      style={{
        transform: CSS.Transform.toString(transform),
        transition,
        opacity: isDragging ? 0.4 : 1,
        zIndex: isDragging ? 10 : undefined,
      }}
      className="relative aspect-[4/5] rounded-xl overflow-hidden bg-gray-100 dark:bg-gray-700 group cursor-grab active:cursor-grabbing touch-none"
      {...attributes}
      {...listeners}
    >
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img
        src={previewOf(item)}
        alt=""
        className="w-full h-full object-cover pointer-events-none select-none"
        onError={(e) => {
          (e.target as HTMLImageElement).style.opacity = '0';
        }}
      />
      {index === 0 && (
        <span className="absolute top-2 left-2 px-2 py-0.5 bg-black/70 text-white text-xs rounded-md font-medium pointer-events-none">
          대표
        </span>
      )}
      <button
        type="button"
        onClick={(e) => {
          e.stopPropagation();
          onRemove();
        }}
        onPointerDown={(e) => e.stopPropagation()}
        className="absolute top-2 right-2 p-1.5 bg-black/60 text-white rounded-full opacity-0 group-hover:opacity-100 transition-opacity hover:bg-black/80"
      >
        <X size={12} />
      </button>
    </div>
  );
}

export default function RelatedProductForm({
  initialValues,
  onSubmit,
  submitLabel = '저장',
}: RelatedProductFormProps) {
  const router = useRouter();
  const idCounter = useRef(0);
  const nextId = () => String(++idCounter.current);

  const [loading, setLoading] = useState(false);
  const [linkUrl, setLinkUrl] = useState(initialValues?.link_url ?? '');

  const [gallery, setGallery] = useState<GalleryItem[]>(() =>
    (initialValues?.images ?? []).map((url) => ({
      id: nextId(),
      kind: 'url' as const,
      url,
    })),
  );
  const galleryRef = useRef<HTMLInputElement>(null);
  const galleryStateRef = useRef(gallery);
  useEffect(() => { galleryStateRef.current = gallery; }, [gallery]);
  useEffect(() => {
    return () => {
      galleryStateRef.current.forEach((item) => {
        if (item.kind === 'file') URL.revokeObjectURL(item.preview);
      });
    };
  }, []);

  const sensors = useSensors(
    useSensor(PointerSensor, { activationConstraint: { distance: 5 } }),
    useSensor(TouchSensor, { activationConstraint: { delay: 250, tolerance: 5 } }),
  );

  const handleDragEnd = (event: DragEndEvent) => {
    const { active, over } = event;
    if (!over || active.id === over.id) return;
    setGallery((prev) => {
      const oldIndex = prev.findIndex((g) => g.id === active.id);
      const newIndex = prev.findIndex((g) => g.id === over.id);
      return arrayMove(prev, oldIndex, newIndex);
    });
  };

  const handleGalleryChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = Array.from(e.target.files ?? []);
    if (!files.length) return;
    setGallery((prev) => [
      ...prev,
      ...files.map((f) => ({
        id: nextId(),
        kind: 'file' as const,
        file: f,
        preview: URL.createObjectURL(f),
      })),
    ]);
    e.target.value = '';
  };

  const removeGallery = (index: number) =>
    setGallery((prev) => {
      const item = prev[index];
      if (item.kind === 'file') URL.revokeObjectURL(item.preview);
      return prev.filter((_, i) => i !== index);
    });

  const handleSave = async () => {
    if (loading) return;
    if (gallery.length === 0) {
      alert('이미지를 1장 이상 등록해주세요.');
      return;
    }
    setLoading(true);
    try {
      const images = await Promise.all(gallery.map(resolveUrl));
      await onSubmit({ images, link_url: linkUrl.trim() || null });
    } catch (err) {
      alert(err instanceof Error ? err.message : '저장에 실패했습니다.');
    } finally {
      setLoading(false);
    }
  };

  const saveButtonLabel = loading ? '저장 중...' : submitLabel;

  return (
    <div className="flex flex-col lg:flex-row gap-6 lg:gap-8 items-start max-w-5xl w-full">
      {/* 모바일 액션 바 */}
      <div className="lg:hidden w-full bg-white dark:bg-gray-800 rounded-xl border border-gray-100 dark:border-gray-700 p-4">
        <div className="flex items-center gap-3 justify-end">
          <button
            type="button"
            onClick={() => router.back()}
            className="px-4 py-2 text-sm border border-gray-200 dark:border-gray-700 rounded-lg text-gray-600 dark:text-gray-400 hover:bg-gray-50 dark:hover:bg-gray-700 transition-colors"
          >
            취소
          </button>
          <button
            type="button"
            onClick={handleSave}
            disabled={loading}
            className="px-4 py-2 text-sm bg-black dark:bg-white text-white dark:text-black rounded-lg font-medium hover:opacity-80 transition-opacity disabled:opacity-50"
          >
            {saveButtonLabel}
          </button>
        </div>
      </div>

      {/* 메인 폼 */}
      <div className="w-full lg:flex-1 bg-white dark:bg-gray-800 rounded-xl border border-gray-100 dark:border-gray-700 p-4 sm:p-6">
        <div>
          <div className="flex items-baseline gap-2 mb-2">
            <label className="text-sm font-medium text-gray-700 dark:text-gray-300">
              상품 이미지
            </label>
            <span className="text-xs text-gray-400">
              권장 1080 × 1350px · 첫 번째가 대표 이미지 · 드래그로 순서 변경
            </span>
          </div>

          <DndContext
            sensors={sensors}
            collisionDetection={closestCenter}
            onDragEnd={handleDragEnd}
          >
            <SortableContext
              items={gallery.map((g) => g.id)}
              strategy={rectSortingStrategy}
            >
              <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
                {gallery.map((item, idx) => (
                  <SortableImageItem
                    key={item.id}
                    item={item}
                    index={idx}
                    onRemove={() => removeGallery(idx)}
                  />
                ))}

                {/* 추가 버튼 */}
                <button
                  type="button"
                  onClick={() => galleryRef.current?.click()}
                  className="aspect-[4/5] rounded-xl border-2 border-dashed border-gray-200 dark:border-gray-700 flex flex-col items-center justify-center gap-2 hover:border-gray-400 dark:hover:border-gray-500 transition-colors cursor-pointer bg-gray-50 dark:bg-gray-900"
                >
                  <Plus size={20} className="text-gray-400" />
                  <span className="text-xs text-gray-400">이미지 추가</span>
                </button>
              </div>
            </SortableContext>
          </DndContext>

          <input
            ref={galleryRef}
            type="file"
            accept="image/jpeg,image/png,image/webp"
            multiple
            className="hidden"
            onChange={handleGalleryChange}
          />
        </div>

        {/* 연결 링크 */}
        <div className="mt-8">
          <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1.5">
            연결 링크
            <span className="ml-1.5 text-xs font-normal text-gray-400">
              (선택 · 이미지 클릭 시 이동할 주소)
            </span>
          </label>
          <input
            type="url"
            value={linkUrl}
            onChange={(e) => setLinkUrl(e.target.value)}
            placeholder="https://..."
            className={INPUT_CLASS}
          />
        </div>
      </div>

      {/* 우측 액션 패널 (데스크탑) */}
      <div className="hidden lg:block w-52 shrink-0">
        <div className="sticky top-6 bg-white dark:bg-gray-800 rounded-xl border border-gray-100 dark:border-gray-700 p-4 space-y-3">
          <button
            type="button"
            onClick={handleSave}
            disabled={loading}
            className="w-full px-4 py-2.5 text-sm bg-black dark:bg-white text-white dark:text-black rounded-lg font-medium hover:opacity-80 transition-opacity disabled:opacity-50"
          >
            {saveButtonLabel}
          </button>
          <button
            type="button"
            onClick={() => router.back()}
            className="w-full px-4 py-2.5 text-sm border border-gray-200 dark:border-gray-700 rounded-lg text-gray-600 dark:text-gray-400 hover:bg-gray-50 dark:hover:bg-gray-700 transition-colors"
          >
            취소
          </button>
        </div>
      </div>
    </div>
  );
}
