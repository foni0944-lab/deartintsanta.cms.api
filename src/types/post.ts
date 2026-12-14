export type PostStatus = 'draft' | 'published';

export interface Post {
  id: string;
  content: string | null;
  images: string[];
  status: PostStatus;
  published_at: string | null;
  author_id: string | null;
  sort_order: number | null;
  created_at: string;
  updated_at: string;
}

export interface PostFormInput {
  content: string;
  images: string[];
  status: PostStatus;
}
