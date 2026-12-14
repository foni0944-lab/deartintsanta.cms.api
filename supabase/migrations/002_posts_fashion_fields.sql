-- deartintsanta_posts 테이블 생성 (멱등 — 재실행 안전)
-- Supabase Dashboard > SQL Editor에서 실행

DROP TABLE IF EXISTS public.deartintsanta_posts CASCADE;

CREATE TABLE public.deartintsanta_posts (
  id           UUID        PRIMARY KEY DEFAULT gen_random_uuid(),
  content      TEXT,
  images       TEXT[]      NOT NULL DEFAULT '{}',
  status       TEXT        NOT NULL DEFAULT 'draft' CHECK (status IN ('draft', 'published')),
  published_at TIMESTAMPTZ,
  author_id    UUID,
  sort_order   INTEGER,
  created_at   TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at   TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX deartintsanta_posts_status_idx       ON public.deartintsanta_posts(status);
CREATE INDEX deartintsanta_posts_sort_order_idx   ON public.deartintsanta_posts(sort_order);
CREATE INDEX deartintsanta_posts_published_at_idx ON public.deartintsanta_posts(published_at DESC);

CREATE TRIGGER deartintsanta_posts_updated_at
  BEFORE UPDATE ON public.deartintsanta_posts
  FOR EACH ROW EXECUTE PROCEDURE public.set_updated_at();

ALTER TABLE public.deartintsanta_posts ENABLE ROW LEVEL SECURITY;

CREATE POLICY "published posts readable by all"
  ON public.deartintsanta_posts FOR SELECT
  USING (status = 'published');

CREATE POLICY "authenticated full access"
  ON public.deartintsanta_posts FOR ALL
  TO authenticated
  USING (true)
  WITH CHECK (true);

CREATE POLICY "service_role full access"
  ON public.deartintsanta_posts FOR ALL
  TO service_role
  USING (true);
