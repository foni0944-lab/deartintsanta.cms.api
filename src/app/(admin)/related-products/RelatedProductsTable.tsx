'use client';

import { useState, useRef, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { GripVertical, MoreVertical, Pencil, Trash2 } from 'lucide-react';
import { deleteRelatedProductAction, updateRelatedProductsSortOrderAction } from './actions';
import type { RelatedProduct } from '@/types/relatedProduct';

export default function RelatedProductsTable({ items: initialItems }: { items: RelatedProduct[] }) {
  const router = useRouter();
  const [items, setItems] = useState(initialItems);
  const [deleting, setDeleting] = useState<string | null>(null);
  const [draggingId, setDraggingId] = useState<string | null>(null);
  const [openMenuId, setOpenMenuId] = useState<string | null>(null);
  const dragIndex = useRef<number | null>(null);
  const itemsRef = useRef(initialItems);
  const menuRef = useRef<HTMLDivElement | null>(null);
  const isDragHandleActive = useRef(false);

  useEffect(() => {
    const handleClickOutside = (e: MouseEvent) => {
      if (menuRef.current && !menuRef.current.contains(e.target as Node)) {
        setOpenMenuId(null);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  useEffect(() => {
    setItems(initialItems);
    itemsRef.current = initialItems;
  }, [initialItems]);

  const handleDragStart = (e: React.DragEvent, index: number, id: string) => {
    if (!isDragHandleActive.current) {
      e.preventDefault();
      return;
    }
    dragIndex.current = index;
    setDraggingId(id);
  };

  const handleDragOver = (e: React.DragEvent, index: number) => {
    e.preventDefault();
    if (dragIndex.current === null || dragIndex.current === index) return;
    const next = [...items];
    const [moved] = next.splice(dragIndex.current, 1);
    next.splice(index, 0, moved);
    dragIndex.current = index;
    itemsRef.current = next;
    setItems(next);
  };

  const handleDrop = async () => {
    if (dragIndex.current === null) return;
    const snapshot = itemsRef.current;
    try {
      await updateRelatedProductsSortOrderAction(
        snapshot.map((p, i) => ({ id: p.id, sort_order: i + 1 })),
      );
    } catch {
      alert('순서 저장에 실패했습니다.');
      setItems(initialItems);
    }
  };

  const handleDragEnd = () => {
    isDragHandleActive.current = false;
    setDraggingId(null);
    dragIndex.current = null;
  };

  const handleDelete = async (id: string) => {
    setOpenMenuId(null);
    if (!confirm('정말 삭제하시겠습니까?')) return;
    setDeleting(id);
    try {
      await deleteRelatedProductAction(id);
      router.refresh();
    } catch {
      alert('삭제에 실패했습니다.');
    } finally {
      setDeleting(null);
    }
  };

  return (
    <div className="bg-white dark:bg-gray-800 rounded-xl border border-gray-100 dark:border-gray-700 overflow-visible">
      <table className="w-full text-sm">
        <thead>
          <tr className="border-b border-gray-100 dark:border-gray-700">
            <th className="px-2 py-3 w-8" />
            <th className="text-left px-4 py-3 text-gray-500 dark:text-gray-400 font-medium">상품 이미지</th>
            <th className="text-left px-4 py-3 text-gray-500 dark:text-gray-400 font-medium w-24 hidden sm:table-cell">이미지 수</th>
            <th className="text-left px-4 py-3 text-gray-500 dark:text-gray-400 font-medium w-36 hidden sm:table-cell">등록일</th>
            <th className="px-4 py-3 w-20" />
          </tr>
        </thead>
        <tbody className="divide-y divide-gray-50 dark:divide-gray-700">
          {items.map((item, index) => (
            <tr
              key={item.id}
              draggable
              onDragStart={(e) => handleDragStart(e, index, item.id)}
              onDragOver={(e) => handleDragOver(e, index)}
              onDrop={handleDrop}
              onDragEnd={handleDragEnd}
              className={`transition-colors hover:bg-gray-50 dark:hover:bg-gray-750 ${
                draggingId === item.id ? 'opacity-40' : ''
              }`}
            >
              <td className="pl-3 pr-1 py-3">
                <GripVertical
                  size={16}
                  onMouseDown={() => { isDragHandleActive.current = true; }}
                  className="text-gray-300 dark:text-gray-600 cursor-grab active:cursor-grabbing"
                />
              </td>
              <td className="px-4 py-3">
                <div className="flex items-center gap-3">
                  {item.images[0] ? (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img
                      src={item.images[0]}
                      alt=""
                      className="w-12 h-8 object-cover rounded-md bg-gray-100 dark:bg-gray-700 shrink-0"
                    />
                  ) : (
                    <div className="w-12 h-8 rounded-md bg-gray-100 dark:bg-gray-700 shrink-0" />
                  )}
                  <span className="text-sm text-gray-500 dark:text-gray-400 font-mono">
                    {item.id.slice(0, 8)}
                  </span>
                </div>
              </td>
              <td className="px-4 py-3 text-gray-400 hidden sm:table-cell">
                {item.images.length}장
              </td>
              <td className="px-4 py-3 text-gray-400 hidden sm:table-cell">
                {new Date(item.created_at).toLocaleDateString('ko-KR')}
              </td>
              <td className="px-4 py-3">
                <div className="relative flex items-center justify-end" ref={openMenuId === item.id ? menuRef : null}>
                  <button
                    onClick={() => setOpenMenuId(openMenuId === item.id ? null : item.id)}
                    className="p-1.5 rounded text-gray-400 hover:bg-gray-100 dark:hover:bg-gray-700 hover:text-gray-600 dark:hover:text-gray-300 transition-colors"
                  >
                    <MoreVertical size={16} />
                  </button>
                  {openMenuId === item.id && (
                    <div className="absolute right-0 top-8 z-50 w-44 bg-white dark:bg-gray-800 border border-gray-200 dark:border-gray-700 rounded-xl shadow-lg py-1 text-sm">
                      <button
                        onClick={() => { setOpenMenuId(null); router.push(`/related-products/${item.id}/edit`); }}
                        className="flex items-center gap-2.5 w-full px-4 py-2.5 text-gray-700 dark:text-gray-200 hover:bg-gray-50 dark:hover:bg-gray-700 transition-colors"
                      >
                        <Pencil size={14} className="text-gray-400" />
                        수정
                      </button>
                      <div className="my-1 border-t border-gray-100 dark:border-gray-700" />
                      <button
                        onClick={() => handleDelete(item.id)}
                        disabled={deleting !== null}
                        className="flex items-center gap-2.5 w-full px-4 py-2.5 text-red-500 hover:bg-red-50 dark:hover:bg-red-900/20 transition-colors disabled:opacity-40"
                      >
                        <Trash2 size={14} />
                        삭제
                      </button>
                    </div>
                  )}
                </div>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
