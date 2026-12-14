export interface RelatedProduct {
  id: string;
  images: string[];
  link_url: string | null;
  sort_order: number;
  created_at: string;
  updated_at: string;
}

export interface RelatedProductFormInput {
  images: string[];
  link_url: string | null;
}
