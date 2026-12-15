-- Create course_lessons table for managing course lessons

CREATE TABLE IF NOT EXISTS public.course_lessons (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    course_id UUID NOT NULL,
    title TEXT NOT NULL,
    content TEXT,
    video_url TEXT,
    order_index INTEGER NOT NULL DEFAULT 0,
    duration_minutes INTEGER DEFAULT 0,
    is_published BOOLEAN DEFAULT true,
    created_at TIMESTAMPTZ DEFAULT NOW(),
    updated_at TIMESTAMPTZ DEFAULT NOW(),
    
    -- Add foreign key constraint to courses table
    CONSTRAINT fk_course_lessons_course_id 
        FOREIGN KEY (course_id) 
        REFERENCES public.courses(id) 
        ON DELETE CASCADE
);

-- Add indexes for performance
CREATE INDEX IF NOT EXISTS idx_course_lessons_course_id ON public.course_lessons(course_id);
CREATE INDEX IF NOT EXISTS idx_course_lessons_order ON public.course_lessons(course_id, order_index);

-- Add unique constraint to prevent duplicate order within same course
DO $$
BEGIN
    IF NOT EXISTS (
        SELECT 1
        FROM public.course_lessons
        GROUP BY course_id, order_index
        HAVING COUNT(*) > 1
    ) THEN
        CREATE UNIQUE INDEX IF NOT EXISTS uq_course_lesson_order
            ON public.course_lessons(course_id, order_index);
    ELSE
        RAISE NOTICE 'Unique course lesson order index skipped because duplicate order values exist';
    END IF;
END;
$$;

-- Enable RLS (Row Level Security)
ALTER TABLE public.course_lessons ENABLE ROW LEVEL SECURITY;

-- Create RLS policies
-- Allow everyone to read published lessons
DROP POLICY IF EXISTS "Anyone can read published lessons" ON public.course_lessons;
CREATE POLICY "Anyone can read published lessons" 
    ON public.course_lessons FOR SELECT 
    USING (is_published = true);

-- Function to update courses.lessons_count automatically
CREATE OR REPLACE FUNCTION public.update_course_lesson_count()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = pg_catalog, public, pg_temp
AS $$
DECLARE
    old_course_id uuid;
    new_course_id uuid;
BEGIN
    IF TG_OP <> 'INSERT' THEN
        old_course_id := OLD.course_id;
    END IF;
    IF TG_OP <> 'DELETE' THEN
        new_course_id := NEW.course_id;
    END IF;

    IF old_course_id IS NOT NULL THEN
        UPDATE public.courses AS course
        SET lessons_count = (
            SELECT COUNT(*)::integer
            FROM public.course_lessons AS lesson
            WHERE lesson.course_id = old_course_id
              AND lesson.is_published IS TRUE
        )
        WHERE course.id = old_course_id;
    END IF;

    IF new_course_id IS NOT NULL AND new_course_id IS DISTINCT FROM old_course_id THEN
        UPDATE public.courses AS course
        SET lessons_count = (
            SELECT COUNT(*)::integer
            FROM public.course_lessons AS lesson
            WHERE lesson.course_id = new_course_id
              AND lesson.is_published IS TRUE
        )
        WHERE course.id = new_course_id;
    END IF;

    RETURN NULL;
END;
$$;

-- Create trigger to auto-update lesson count
DROP TRIGGER IF EXISTS trigger_update_course_lesson_count ON public.course_lessons;
CREATE TRIGGER trigger_update_course_lesson_count
    AFTER INSERT OR UPDATE OR DELETE ON public.course_lessons
    FOR EACH ROW
    EXECUTE FUNCTION public.update_course_lesson_count();
