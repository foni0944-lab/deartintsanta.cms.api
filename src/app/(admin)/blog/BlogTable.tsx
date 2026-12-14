'use client';

import { useState, useRef, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { GripVertical, MoreVertical, Pencil, ExternalLink, Copy, Trash2 } from 'lucide-react';
import { deletePostAction, updatePostsSortOrderAction, duplicatePostAction } from './actions';
import type { Post } from '@/types/post';

const STATUS_LABEL: Record<string, string> = {
  published: '발행됨',
  draft: '초안',
};

const STATUS_CLASS: Record<string, string> = {
  published: 'bg-green-100 text-green-700 dark:bg-green-900/30 dark:text-green-400',
  draft: 'bg-gray-100 text-gray-500 dark:bg-gray-700 dark:text-gray-400',
};

export default function BlogTable({ posts }: { posts: Post[] }) {
  const router = useRouter();
  const [items, setItems] = useState(posts);
  const [deleting, setDeleting] = useState<string | null>(null);
  const [duplicating, setDuplicating] = useState<string | null>(null);
  const [draggingId, setDraggingId] = useState<string | null>(null);
  const [openMenuId, setOpenMenuId] = useState<string | null>(null);
  const dragIndex = useRef<number | null>(null);
  const itemsRef = useRef(posts);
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
    setItems(posts);
    itemsRef.current = posts;
  }, [posts]);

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
      await updatePostsSortOrderAction(
        snapshot.map((p, i) => ({ id: p.id, sort_order: i + 1 })),
      );
    } catch {
      alert('순서 저장에 실패했습니다.');
      setItems(posts);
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
      await deletePostAction(id);
      router.refresh();
    } catch {
      alert('삭제에 실패했습니다.');
    } finally {
      setDeleting(null);
    }
  };

  const handleDuplicate = async (post: Post) => {
    setOpenMenuId(null);
    if (duplicating) return;
    setDuplicating(post.id);
    const snapshot = [...items];
    try {
      const newPost = await duplicatePostAction(post.id);
      const index = items.findIndex(p => p.id === post.id);
      if (index === -1) { router.refresh(); return; }
      const newItems = [...items];
      newItems.splice(index + 1, 0, newPost);
      setItems(newItems);
      await updatePostsSortOrderAction(
        newItems.map((p, i) => ({ id: p.id, sort_order: i + 1 })),
      );
      router.refresh();
    } catch {
      setItems(snapshot);
      router.refresh();
      alert('복제에 실패했습니다.');
    } finally {
      setDuplicating(null);
    }
  };

  const handleOpenInNewTab = (id: string) => {
    const siteUrl = process.env.NEXT_PUBLIC_SITE_URL ?? window.location.origin;
    window.open(`${siteUrl}/posts/${id}`, '_blank');
    setOpenMenuId(null);
  };

  return (
    <div className="bg-white dark:bg-gray-800 rounded-xl border border-gray-100 dark:border-gray-700 overflow-visible">
      <table className="w-full text-sm">
        <thead>
          <tr className="border-b border-gray-100 dark:border-gray-700">
            <th className="px-2 py-3 w-8" />
            <th className="text-left px-4 py-3 text-gray-500 dark:text-gray-400 font-medium">게시물</th>
            <th className="text-left px-4 py-3 text-gray-500 dark:text-gray-400 font-medium w-24">상태</th>
            <th className="text-left px-4 py-3 text-gray-500 dark:text-gray-400 font-medium w-36 hidden sm:table-cell">작성일</th>
            <th className="px-4 py-3 w-20" />
          </tr>
        </thead>
        <tbody className="divide-y divide-gray-50 dark:divide-gray-700">
          {items.map((post, index) => (
            <tr
              key={post.id}
              draggable
              onDragStart={(e) => handleDragStart(e, index, post.id)}
              onDragOver={(e) => handleDragOver(e, index)}
              onDrop={handleDrop}
              onDragEnd={handleDragEnd}
              className={`transition-colors hover:bg-gray-50 dark:hover:bg-gray-750 ${
                draggingId === post.id ? 'opacity-40' : ''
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
                  {post.images[0] ? (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img
                      src={post.images[0]}
                      alt=""
                      className="w-12 h-8 object-cover rounded-md bg-gray-100 dark:bg-gray-700 shrink-0"
                    />
                  ) : (
                    <div className="w-12 h-8 rounded-md bg-gray-100 dark:bg-gray-700 shrink-0" />
                  )}
                  <span className="text-sm text-gray-500 dark:text-gray-400 font-mono">
                    {post.id.slice(0, 8)}
                  </span>
                </div>
              </td>
              <td className="px-4 py-3">
                <span className={`px-2 py-0.5 rounded-full text-xs font-medium ${STATUS_CLASS[post.status]}`}>
                  {STATUS_LABEL[post.status]}
                </span>
              </td>
              <td className="px-4 py-3 text-gray-400 hidden sm:table-cell">
                {new Date(post.created_at).toLocaleDateString('ko-KR')}
              </td>
              <td className="px-4 py-3">
                <div className="relative flex items-center justify-end" ref={openMenuId === post.id ? menuRef : null}>
                  <button
                    onClick={() => setOpenMenuId(openMenuId === post.id ? null : post.id)}
                    className="p-1.5 rounded text-gray-400 hover:bg-gray-100 dark:hover:bg-gray-700 hover:text-gray-600 dark:hover:text-gray-300 transition-colors"
                  >
                    <MoreVertical size={16} />
                  </button>
                  {openMenuId === post.id && (
                    <div className="absolute right-0 top-8 z-50 w-44 bg-white dark:bg-gray-800 border border-gray-200 dark:border-gray-700 rounded-xl shadow-lg py-1 text-sm">
                      <button
                        onClick={() => { setOpenMenuId(null); router.push(`/blog/${post.id}/edit`); }}
                        className="flex items-center gap-2.5 w-full px-4 py-2.5 text-gray-700 dark:text-gray-200 hover:bg-gray-50 dark:hover:bg-gray-700 transition-colors"
                      >
                        <Pencil size={14} className="text-gray-400" />
                        상세 편집
                      </button>
                      <button
                        onClick={() => handleOpenInNewTab(post.id)}
                        className="flex items-center gap-2.5 w-full px-4 py-2.5 text-gray-700 dark:text-gray-200 hover:bg-gray-50 dark:hover:bg-gray-700 transition-colors"
                      >
                        <ExternalLink size={14} className="text-gray-400" />
                        새 탭에서 열기
                      </button>
                      <button
                        onClick={() => handleDuplicate(post)}
                        disabled={duplicating !== null}
                        className="flex items-center gap-2.5 w-full px-4 py-2.5 text-gray-700 dark:text-gray-200 hover:bg-gray-50 dark:hover:bg-gray-700 transition-colors disabled:opacity-40"
                      >
                        <Copy size={14} className="text-gray-400" />
                        복사
                      </button>
                      <div className="my-1 border-t border-gray-100 dark:border-gray-700" />
                      <button
                        onClick={() => handleDelete(post.id)}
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
