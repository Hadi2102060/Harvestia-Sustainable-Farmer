-- Migration: Community Forum & Crop Calendar Reminders

-- 1. Community Posts
CREATE TABLE IF NOT EXISTS public.community_posts (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid REFERENCES auth.users(id) ON DELETE SET NULL,
  author_name text NOT NULL DEFAULT 'Harvestia Member',
  title text NOT NULL,
  content text NOT NULL,
  tag text NOT NULL DEFAULT 'সাধারণ',
  image_url text,
  likes integer NOT NULL DEFAULT 0,
  created_at timestamptz NOT NULL DEFAULT now()
);

-- 2. Community Replies
CREATE TABLE IF NOT EXISTS public.community_replies (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  post_id uuid NOT NULL REFERENCES public.community_posts(id) ON DELETE CASCADE,
  user_id uuid REFERENCES auth.users(id) ON DELETE SET NULL,
  author_name text NOT NULL DEFAULT 'Harvestia Member',
  content text NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now()
);

-- 3. Crop Reminders
CREATE TABLE IF NOT EXISTS public.crop_reminders (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  title text NOT NULL,
  due_date text NOT NULL DEFAULT 'নির্ধারিত নয়',
  done boolean NOT NULL DEFAULT false,
  created_at timestamptz NOT NULL DEFAULT now()
);

-- Enable RLS
ALTER TABLE public.community_posts ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.community_replies ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.crop_reminders ENABLE ROW LEVEL SECURITY;

-- Policies for community_posts
CREATE POLICY "Anyone can read community posts"
  ON public.community_posts FOR SELECT
  USING (true);

CREATE POLICY "Authenticated users can create community posts"
  ON public.community_posts FOR INSERT
  TO authenticated
  WITH CHECK (auth.uid() = user_id OR user_id IS NULL);

CREATE POLICY "Authenticated users can update likes on posts"
  ON public.community_posts FOR UPDATE
  TO authenticated
  USING (true);

CREATE POLICY "Authors can delete own posts"
  ON public.community_posts FOR DELETE
  TO authenticated
  USING (auth.uid() = user_id);

-- Policies for community_replies
CREATE POLICY "Anyone can read community replies"
  ON public.community_replies FOR SELECT
  USING (true);

CREATE POLICY "Authenticated users can create community replies"
  ON public.community_replies FOR INSERT
  TO authenticated
  WITH CHECK (auth.uid() = user_id OR user_id IS NULL);

CREATE POLICY "Authors can update own replies"
  ON public.community_replies FOR UPDATE
  TO authenticated
  USING (auth.uid() = user_id);

CREATE POLICY "Authors can delete own replies"
  ON public.community_replies FOR DELETE
  TO authenticated
  USING (auth.uid() = user_id);

-- Policies for crop_reminders (strictly per-user)
CREATE POLICY "Users can view own reminders"
  ON public.crop_reminders FOR SELECT
  TO authenticated
  USING (auth.uid() = user_id);

CREATE POLICY "Users can insert own reminders"
  ON public.crop_reminders FOR INSERT
  TO authenticated
  WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users can update own reminders"
  ON public.crop_reminders FOR UPDATE
  TO authenticated
  USING (auth.uid() = user_id);

CREATE POLICY "Users can delete own reminders"
  ON public.crop_reminders FOR DELETE
  TO authenticated
  USING (auth.uid() = user_id);
