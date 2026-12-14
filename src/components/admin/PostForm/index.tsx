"use client";

import { useState, useRef, useEffect } from "react";
import { useRouter } from "next/navigation";
import { X, Plus } from "lucide-react";
import {
  DndContext,
  closestCenter,
  PointerSensor,
  TouchSensor,
  useSensor,
  useSensors,
} from "@dnd-kit/core";
import type { DragEndEvent } from "@dnd-kit/core";
import {
  SortableContext,
  rectSortingStrategy,
  useSortable,
  arrayMove,
} from "@dnd-kit/sortable";
import { CSS } from "@dnd-kit/utilities";
import RichEditor from "@/components/admin/RichEditor";
import { uploadPostImageAction } from "@/app/(admin)/blog/actions";
import type { PostFormInput, PostStatus } from "@/types/post";

interface PostFormProps {
  initialValues?: Partial<PostFormInput>;
  onSubmit: (input: PostFormInput, status: PostStatus) => Promise<void>;
  submitLabel?: string;
}

type RawImageItem =
  | { kind: "url"; url: string }
  | { kind: "file"; file: File; preview: string };
type GalleryItem = RawImageItem & { id: string };

const CHECKBOX_CLASS =
  "w-4 h-4 rounded border-gray-300 accent-black dark:accent-white focus:ring-black dark:focus:ring-white";

function previewOf(item: GalleryItem): string {
  return item.kind === "url" ? item.url : item.preview;
}

async function resolveUrl(item: GalleryItem): Promise<string> {
  if (item.kind === "url") return item.url;
  const fd = new FormData();
  fd.append("file", item.file);
  fd.append("folder", "gallery");
  return uploadPostImageAction(fd);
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
          (e.target as HTMLImageElement).style.opacity = "0";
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

export default function PostForm({
  initialValues,
  onSubmit,
  submitLabel = "저장",
}: PostFormProps) {
  const router = useRouter();
  const idCounter = useRef(0);
  const nextId = () => String(++idCounter.current);

  const [content, setContent] = useState(initialValues?.content ?? "");
  const [isPublished, setIsPublished] = useState(
    initialValues?.status === "published",
  );
  const [loading, setLoading] = useState(false);

  const [gallery, setGallery] = useState<GalleryItem[]>(() =>
    (initialValues?.images ?? []).map((url) => ({
      id: nextId(),
      kind: "url" as const,
      url,
    })),
  );
  const galleryRef = useRef<HTMLInputElement>(null);
  const galleryStateRef = useRef(gallery);
  useEffect(() => { galleryStateRef.current = gallery; }, [gallery]);
  useEffect(() => {
    return () => {
      galleryStateRef.current.forEach((item) => {
        if (item.kind === "file") URL.revokeObjectURL(item.preview);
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
        kind: "file" as const,
        file: f,
        preview: URL.createObjectURL(f),
      })),
    ]);
    e.target.value = "";
  };

  const removeGallery = (index: number) =>
    setGallery((prev) => {
      const item = prev[index];
      if (item.kind === "file") URL.revokeObjectURL(item.preview);
      return prev.filter((_, i) => i !== index);
    });

  const handleSave = async () => {
    if (loading) return;
    setLoading(true);
    try {
      const images = await Promise.all(gallery.map(resolveUrl));
      const status: PostStatus = isPublished ? "published" : "draft";
      await onSubmit({ content, images, status }, status);
    } catch (err) {
      alert(err instanceof Error ? err.message : "저장에 실패했습니다.");
    } finally {
      setLoading(false);
    }
  };

  const saveButtonLabel = loading
    ? "저장 중..."
    : isPublished
      ? submitLabel
      : "임시저장";

  const actionBar = (id: string) => (
    <label htmlFor={id} className="flex items-center gap-2 cursor-pointer">
      <input
        id={id}
        type="checkbox"
        checked={isPublished}
        onChange={(e) => setIsPublished(e.target.checked)}
        className={CHECKBOX_CLASS}
      />
      <span className="text-sm text-gray-700 dark:text-gray-300">
        발행 (프론트에 노출)
      </span>
    </label>
  );

  return (
    <div className="flex flex-col lg:flex-row gap-6 lg:gap-8 items-start max-w-5xl w-full">
      {/* 모바일 액션 바 */}
      <div className="lg:hidden w-full bg-white dark:bg-gray-800 rounded-xl border border-gray-100 dark:border-gray-700 p-4">
        <div className="flex items-center gap-3">
          <div className="mr-auto">{actionBar("isPublished-mobile")}</div>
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
        <div className="space-y-8">
          {/* 이미지 목록 */}
          <div>
            <div className="flex items-baseline gap-2 mb-2">
              <label className="text-sm font-medium text-gray-700 dark:text-gray-300">
                이미지 목록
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

          {/* 본문 */}
          <div>
            <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1.5">
              본문
              <span className="ml-1.5 text-xs font-normal text-gray-400">
                (선택)
              </span>
            </label>
            <RichEditor value={content} onChange={setContent} />
          </div>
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
          <div className="pt-3 mt-1 border-t border-gray-100 dark:border-gray-700">
            {actionBar("isPublished-desktop")}
          </div>
        </div>
      </div>
    </div>
  );
}
