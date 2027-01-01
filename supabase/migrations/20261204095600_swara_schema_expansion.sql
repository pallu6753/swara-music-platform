-- ============================================================================
-- Swara Phase 2: Supabase Database Schema Expansion
-- Migration: 20261204095600_swara_schema_expansion.sql
--
-- Adds 6 core ecosystem modules + supporting normalization tables & storage:
--   A. harmony_rooms + room_participants
--   B. room_queue_items
--   C. reels + reel_likes + reels-media storage bucket
--   D. song_lyrics_cache
--   E. academy_progress
--   F. game_scores + game_leaderboard view
--
-- Reuses existing auth.users, public.profiles, public.user_roles,
-- public.has_role(), and public.update_updated_at_column().
-- ============================================================================

-- ============================================================================
-- A. HARMONY ROOMS & PARTICIPANTS
-- ============================================================================

CREATE TABLE IF NOT EXISTS public.harmony_rooms (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  host_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  name TEXT NOT NULL CHECK (char_length(btrim(name)) BETWEEN 2 AND 100),
  description TEXT CHECK (description IS NULL OR char_length(description) <= 500),
  vibe TEXT CHECK (vibe IS NULL OR char_length(vibe) <= 60),
  is_public BOOLEAN NOT NULL DEFAULT true,
  -- Invite code allows private rooms to be joined cleanly without exposing room IDs publicly
  invite_code TEXT UNIQUE,
  status TEXT NOT NULL DEFAULT 'active' CHECK (status IN ('active', 'ended')),
  max_participants INT NOT NULL DEFAULT 50 CHECK (max_participants BETWEEN 2 AND 500),
  current_listeners INT NOT NULL DEFAULT 1 CHECK (current_listeners >= 0),
  -- Synchronized playback state for Phase 3 real-time listening
  current_track_id TEXT,
  current_track_json JSONB,
  is_playing BOOLEAN NOT NULL DEFAULT false,
  playback_position_sec NUMERIC NOT NULL DEFAULT 0 CHECK (playback_position_sec >= 0),
  last_synced_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  ended_at TIMESTAMPTZ,
  CONSTRAINT harmony_rooms_ended_consistency CHECK (
    (status = 'active' AND ended_at IS NULL) OR (status = 'ended')
  )
);

COMMENT ON TABLE public.harmony_rooms IS 'Collaborative listening rooms with host ownership, visibility, capacity limits, and playback sync state.';

CREATE INDEX IF NOT EXISTS idx_harmony_rooms_status_public
  ON public.harmony_rooms(status, is_public, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_harmony_rooms_host
  ON public.harmony_rooms(host_id, created_at DESC);

CREATE TABLE IF NOT EXISTS public.room_participants (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  room_id UUID NOT NULL REFERENCES public.harmony_rooms(id) ON DELETE CASCADE,
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  role TEXT NOT NULL DEFAULT 'listener' CHECK (role IN ('host', 'cohost', 'listener')),
  joined_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  last_seen_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  UNIQUE (room_id, user_id)
);

COMMENT ON TABLE public.room_participants IS 'Normalized room membership & live listener tracking to enforce private room and queue RLS without recursion.';

CREATE INDEX IF NOT EXISTS idx_room_participants_room
  ON public.room_participants(room_id, joined_at ASC);
CREATE INDEX IF NOT EXISTS idx_room_participants_user
  ON public.room_participants(user_id);

-- Security-definer helpers prevent circular RLS recursion between harmony_rooms,
-- room_participants, and room_queue_items.
CREATE OR REPLACE FUNCTION public.can_view_harmony_room(_room_id UUID, _user_id UUID)
RETURNS BOOLEAN
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT EXISTS (
    SELECT 1
    FROM public.harmony_rooms r
    WHERE r.id = _room_id
      AND (
        r.is_public = true
        OR r.host_id = _user_id
        OR EXISTS (
          SELECT 1 FROM public.room_participants rp
          WHERE rp.room_id = r.id AND rp.user_id = _user_id
        )
      )
  );
$$;

CREATE OR REPLACE FUNCTION public.can_participate_in_harmony_room(_room_id UUID, _user_id UUID)
RETURNS BOOLEAN
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT EXISTS (
    SELECT 1
    FROM public.harmony_rooms r
    WHERE r.id = _room_id
      AND r.status = 'active'
      AND (
        r.host_id = _user_id
        OR r.is_public = true
        OR EXISTS (
          SELECT 1 FROM public.room_participants rp
          WHERE rp.room_id = r.id AND rp.user_id = _user_id
        )
      )
  );
$$;

CREATE OR REPLACE FUNCTION public.is_harmony_room_host(_room_id UUID, _user_id UUID)
RETURNS BOOLEAN
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT EXISTS (
    SELECT 1
    FROM public.harmony_rooms r
    WHERE r.id = _room_id AND r.host_id = _user_id
  );
$$;

-- Keep ended_at and current_listeners consistent automatically
CREATE OR REPLACE FUNCTION public.handle_harmony_room_lifecycle()
RETURNS TRIGGER
LANGUAGE plpgsql
SET search_path = public
AS $$
BEGIN
  IF NEW.status = 'ended' AND NEW.ended_at IS NULL THEN
    NEW.ended_at = now();
    NEW.is_playing = false;
  ELSIF NEW.status = 'active' THEN
    NEW.ended_at = NULL;
  END IF;
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trg_harmony_rooms_lifecycle ON public.harmony_rooms;
CREATE TRIGGER trg_harmony_rooms_lifecycle
  BEFORE INSERT OR UPDATE ON public.harmony_rooms
  FOR EACH ROW EXECUTE FUNCTION public.handle_harmony_room_lifecycle();

DROP TRIGGER IF EXISTS update_harmony_rooms_updated_at ON public.harmony_rooms;
CREATE TRIGGER update_harmony_rooms_updated_at
  BEFORE UPDATE ON public.harmony_rooms
  FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();

-- Auto-insert host into room_participants on room creation
CREATE OR REPLACE FUNCTION public.handle_harmony_room_created()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  INSERT INTO public.room_participants (room_id, user_id, role)
  VALUES (NEW.id, NEW.host_id, 'host')
  ON CONFLICT (room_id, user_id) DO UPDATE SET role = 'host', last_seen_at = now();
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trg_harmony_room_created ON public.harmony_rooms;
CREATE TRIGGER trg_harmony_room_created
  AFTER INSERT ON public.harmony_rooms
  FOR EACH ROW EXECUTE FUNCTION public.handle_harmony_room_created();

-- Keep harmony_rooms.current_listeners synchronized with room_participants count
CREATE OR REPLACE FUNCTION public.sync_room_listener_count()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  target_room_id UUID;
BEGIN
  target_room_id := COALESCE(NEW.room_id, OLD.room_id);
  UPDATE public.harmony_rooms
  SET current_listeners = (
    SELECT COUNT(*)::INT FROM public.room_participants WHERE room_id = target_room_id
  )
  WHERE id = target_room_id;
  RETURN NULL;
END;
$$;

DROP TRIGGER IF EXISTS trg_sync_room_listener_count ON public.room_participants;
CREATE TRIGGER trg_sync_room_listener_count
  AFTER INSERT OR DELETE ON public.room_participants
  FOR EACH ROW EXECUTE FUNCTION public.sync_room_listener_count();

-- Enforce room status and max_participants even on direct inserts
CREATE OR REPLACE FUNCTION public.enforce_room_participant_capacity()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_room public.harmony_rooms;
  v_count INT;
BEGIN
  SELECT * INTO v_room FROM public.harmony_rooms WHERE id = NEW.room_id FOR UPDATE;
  IF NOT FOUND OR v_room.status <> 'active' THEN
    RAISE EXCEPTION 'Cannot join an inactive or missing Harmony Room';
  END IF;
  SELECT COUNT(*)::INT INTO v_count FROM public.room_participants WHERE room_id = NEW.room_id;
  IF v_count >= v_room.max_participants THEN
    RAISE EXCEPTION 'Harmony Room capacity (%) reached', v_room.max_participants;
  END IF;
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trg_enforce_room_capacity ON public.room_participants;
CREATE TRIGGER trg_enforce_room_capacity
  BEFORE INSERT ON public.room_participants
  FOR EACH ROW EXECUTE FUNCTION public.enforce_room_participant_capacity();

-- RPCs for safe room join (capacity + invite validation) and leave
CREATE OR REPLACE FUNCTION public.join_harmony_room(_room_id UUID, _invite_code TEXT DEFAULT NULL)
RETURNS public.harmony_rooms
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_user_id UUID := auth.uid();
  v_room public.harmony_rooms;
  v_count INT;
  v_already BOOLEAN;
BEGIN
  IF v_user_id IS NULL THEN
    RAISE EXCEPTION 'Authentication required to join a Harmony Room';
  END IF;

  SELECT * INTO v_room FROM public.harmony_rooms WHERE id = _room_id FOR UPDATE;
  IF NOT FOUND THEN
    RAISE EXCEPTION 'Harmony Room not found';
  END IF;
  IF v_room.status <> 'active' THEN
    RAISE EXCEPTION 'This Harmony Room has ended';
  END IF;

  SELECT EXISTS (
    SELECT 1 FROM public.room_participants WHERE room_id = _room_id AND user_id = v_user_id
  ) INTO v_already;

  IF NOT v_already THEN
    IF NOT v_room.is_public AND v_room.host_id <> v_user_id THEN
      IF v_room.invite_code IS NULL OR _invite_code IS DISTINCT FROM v_room.invite_code THEN
        RAISE EXCEPTION 'Invalid invite code for private Harmony Room';
      END IF;
    END IF;

    SELECT COUNT(*)::INT INTO v_count FROM public.room_participants WHERE room_id = _room_id;
    IF v_count >= v_room.max_participants THEN
      RAISE EXCEPTION 'Harmony Room has reached its participant limit (%)', v_room.max_participants;
    END IF;

    INSERT INTO public.room_participants (room_id, user_id, role)
    VALUES (
      _room_id,
      v_user_id,
      CASE WHEN v_room.host_id = v_user_id THEN 'host' ELSE 'listener' END
    );
  ELSE
    UPDATE public.room_participants
    SET last_seen_at = now()
    WHERE room_id = _room_id AND user_id = v_user_id;
  END IF;

  SELECT * INTO v_room FROM public.harmony_rooms WHERE id = _room_id;
  RETURN v_room;
END;
$$;

CREATE OR REPLACE FUNCTION public.leave_harmony_room(_room_id UUID)
RETURNS VOID
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_user_id UUID := auth.uid();
BEGIN
  IF v_user_id IS NULL THEN
    RETURN;
  END IF;
  DELETE FROM public.room_participants
  WHERE room_id = _room_id AND user_id = v_user_id;
END;
$$;

-- RLS: harmony_rooms
GRANT SELECT ON public.harmony_rooms TO anon;
GRANT SELECT, INSERT, UPDATE, DELETE ON public.harmony_rooms TO authenticated;
GRANT ALL ON public.harmony_rooms TO service_role;
ALTER TABLE public.harmony_rooms ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Public active rooms viewable by anyone"
  ON public.harmony_rooms FOR SELECT
  TO anon
  USING (is_public = true AND status = 'active');

CREATE POLICY "Authorized users view harmony rooms"
  ON public.harmony_rooms FOR SELECT
  TO authenticated
  USING (public.can_view_harmony_room(id, auth.uid()));

CREATE POLICY "Authenticated users create own harmony rooms"
  ON public.harmony_rooms FOR INSERT
  TO authenticated
  WITH CHECK (auth.uid() = host_id);

CREATE POLICY "Hosts update their own harmony rooms"
  ON public.harmony_rooms FOR UPDATE
  TO authenticated
  USING (auth.uid() = host_id)
  WITH CHECK (auth.uid() = host_id);

CREATE POLICY "Hosts delete their own harmony rooms"
  ON public.harmony_rooms FOR DELETE
  TO authenticated
  USING (auth.uid() = host_id);

-- RLS: room_participants
GRANT SELECT, INSERT, UPDATE, DELETE ON public.room_participants TO authenticated;
GRANT ALL ON public.room_participants TO service_role;
ALTER TABLE public.room_participants ENABLE ROW LEVEL SECURITY;

CREATE POLICY "View participants of accessible rooms"
  ON public.room_participants FOR SELECT
  TO authenticated
  USING (public.can_view_harmony_room(room_id, auth.uid()));

CREATE POLICY "Users join public or hosted rooms"
  ON public.room_participants FOR INSERT
  TO authenticated
  WITH CHECK (
    auth.uid() = user_id
    AND public.can_participate_in_harmony_room(room_id, auth.uid())
  );

CREATE POLICY "Users update own participant heartbeat"
  ON public.room_participants FOR UPDATE
  TO authenticated
  USING (auth.uid() = user_id)
  WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users leave or hosts remove participants"
  ON public.room_participants FOR DELETE
  TO authenticated
  USING (
    auth.uid() = user_id
    OR public.is_harmony_room_host(room_id, auth.uid())
  );


-- ============================================================================
-- B. ROOM QUEUE ITEMS
-- ============================================================================

CREATE TABLE IF NOT EXISTS public.room_queue_items (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  room_id UUID NOT NULL REFERENCES public.harmony_rooms(id) ON DELETE CASCADE,
  added_by UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  track_id TEXT NOT NULL CHECK (char_length(btrim(track_id)) > 0),
  track_json JSONB NOT NULL,
  position INT NOT NULL DEFAULT 0 CHECK (position >= 0),
  upvotes INT NOT NULL DEFAULT 1 CHECK (upvotes >= 0),
  status TEXT NOT NULL DEFAULT 'queued' CHECK (status IN ('queued', 'playing', 'played', 'removed')),
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

COMMENT ON TABLE public.room_queue_items IS 'Ordered collaborative queue for Harmony Rooms with participant upvoting and host moderation.';

CREATE INDEX IF NOT EXISTS idx_room_queue_room_order
  ON public.room_queue_items(room_id, status, position ASC, upvotes DESC, created_at ASC);
CREATE INDEX IF NOT EXISTS idx_room_queue_added_by
  ON public.room_queue_items(added_by);

DROP TRIGGER IF EXISTS update_room_queue_items_updated_at ON public.room_queue_items;
CREATE TRIGGER update_room_queue_items_updated_at
  BEFORE UPDATE ON public.room_queue_items
  FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();

-- Atomic upvote RPC so authorized participants can upvote queued songs
-- without needing broad UPDATE privileges on another user's row.
CREATE OR REPLACE FUNCTION public.upvote_room_queue_item(_item_id UUID)
RETURNS public.room_queue_items
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_user_id UUID := auth.uid();
  v_item public.room_queue_items;
BEGIN
  IF v_user_id IS NULL THEN
    RAISE EXCEPTION 'Authentication required to upvote queue items';
  END IF;

  SELECT * INTO v_item FROM public.room_queue_items WHERE id = _item_id FOR UPDATE;
  IF NOT FOUND THEN
    RAISE EXCEPTION 'Queue item not found';
  END IF;

  IF NOT public.can_participate_in_harmony_room(v_item.room_id, v_user_id) THEN
    RAISE EXCEPTION 'Not authorized to interact with this Harmony Room queue';
  END IF;

  UPDATE public.room_queue_items
  SET upvotes = upvotes + 1
  WHERE id = _item_id
  RETURNING * INTO v_item;

  RETURN v_item;
END;
$$;

GRANT SELECT, INSERT, UPDATE, DELETE ON public.room_queue_items TO authenticated;
GRANT ALL ON public.room_queue_items TO service_role;
ALTER TABLE public.room_queue_items ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Participants view accessible room queues"
  ON public.room_queue_items FOR SELECT
  TO authenticated
  USING (public.can_view_harmony_room(room_id, auth.uid()));

CREATE POLICY "Authorized participants add to active room queue"
  ON public.room_queue_items FOR INSERT
  TO authenticated
  WITH CHECK (
    auth.uid() = added_by
    AND public.can_participate_in_harmony_room(room_id, auth.uid())
  );

CREATE POLICY "Hosts or track owners update queue items"
  ON public.room_queue_items FOR UPDATE
  TO authenticated
  USING (
    auth.uid() = added_by
    OR public.is_harmony_room_host(room_id, auth.uid())
  )
  WITH CHECK (
    auth.uid() = added_by
    OR public.is_harmony_room_host(room_id, auth.uid())
  );

CREATE POLICY "Hosts or track owners remove queue items"
  ON public.room_queue_items FOR DELETE
  TO authenticated
  USING (
    auth.uid() = added_by
    OR public.is_harmony_room_host(room_id, auth.uid())
  );


-- ============================================================================
-- C. REELS & REEL LIKES + STORAGE BUCKET
-- ============================================================================

CREATE TABLE IF NOT EXISTS public.reels (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  creator_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  title TEXT NOT NULL CHECK (char_length(btrim(title)) BETWEEN 1 AND 140),
  caption TEXT CHECK (caption IS NULL OR char_length(caption) <= 1000),
  -- Store Supabase Storage object paths or CDN URLs (never store binary blobs in Postgres)
  video_url TEXT,
  audio_url TEXT,
  thumbnail_url TEXT,
  track_id TEXT,
  track_json JSONB,
  category TEXT NOT NULL DEFAULT 'trending',
  parent_reel_id UUID REFERENCES public.reels(id) ON DELETE SET NULL,
  visibility TEXT NOT NULL DEFAULT 'public' CHECK (visibility IN ('public', 'unlisted', 'private')),
  status TEXT NOT NULL DEFAULT 'published' CHECK (status IN ('draft', 'published', 'archived')),
  likes_count INT NOT NULL DEFAULT 0 CHECK (likes_count >= 0),
  comments_count INT NOT NULL DEFAULT 0 CHECK (comments_count >= 0),
  views_count INT NOT NULL DEFAULT 0 CHECK (views_count >= 0),
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  CONSTRAINT reels_media_required_when_published CHECK (
    status = 'draft' OR video_url IS NOT NULL OR audio_url IS NOT NULL
  )
);

COMMENT ON TABLE public.reels IS 'Short-form music reels storing metadata and Supabase Storage media URLs/paths.';

CREATE INDEX IF NOT EXISTS idx_reels_public_feed
  ON public.reels(status, visibility, category, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_reels_creator
  ON public.reels(creator_id, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_reels_parent
  ON public.reels(parent_reel_id) WHERE parent_reel_id IS NOT NULL;

DROP TRIGGER IF EXISTS update_reels_updated_at ON public.reels;
CREATE TRIGGER update_reels_updated_at
  BEFORE UPDATE ON public.reels
  FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();

CREATE TABLE IF NOT EXISTS public.reel_likes (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  reel_id UUID NOT NULL REFERENCES public.reels(id) ON DELETE CASCADE,
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  UNIQUE (reel_id, user_id)
);

CREATE INDEX IF NOT EXISTS idx_reel_likes_user
  ON public.reel_likes(user_id, created_at DESC);

-- Maintain reels.likes_count reliably from reel_likes
CREATE OR REPLACE FUNCTION public.sync_reel_likes_count()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  target_reel_id UUID;
BEGIN
  target_reel_id := COALESCE(NEW.reel_id, OLD.reel_id);
  UPDATE public.reels
  SET likes_count = (
    SELECT COUNT(*)::INT FROM public.reel_likes WHERE reel_id = target_reel_id
  )
  WHERE id = target_reel_id;
  RETURN NULL;
END;
$$;

DROP TRIGGER IF EXISTS trg_sync_reel_likes_count ON public.reel_likes;
CREATE TRIGGER trg_sync_reel_likes_count
  AFTER INSERT OR DELETE ON public.reel_likes
  FOR EACH ROW EXECUTE FUNCTION public.sync_reel_likes_count();

CREATE OR REPLACE FUNCTION public.toggle_reel_like(_reel_id UUID)
RETURNS TABLE(liked BOOLEAN, likes_count INT)
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_user_id UUID := auth.uid();
  v_exists BOOLEAN;
  v_count INT;
BEGIN
  IF v_user_id IS NULL THEN
    RAISE EXCEPTION 'Authentication required to like reels';
  END IF;

  IF NOT EXISTS (
    SELECT 1 FROM public.reels r
    WHERE r.id = _reel_id
      AND (r.creator_id = v_user_id OR (r.status = 'published' AND r.visibility IN ('public', 'unlisted')))
  ) THEN
    RAISE EXCEPTION 'Reel not found or not accessible';
  END IF;

  SELECT EXISTS (
    SELECT 1 FROM public.reel_likes WHERE reel_id = _reel_id AND user_id = v_user_id
  ) INTO v_exists;

  IF v_exists THEN
    DELETE FROM public.reel_likes WHERE reel_id = _reel_id AND user_id = v_user_id;
  ELSE
    INSERT INTO public.reel_likes (reel_id, user_id) VALUES (_reel_id, v_user_id);
  END IF;

  SELECT r.likes_count INTO v_count FROM public.reels r WHERE r.id = _reel_id;
  RETURN QUERY SELECT NOT v_exists, v_count;
END;
$$;

-- RLS: reels
GRANT SELECT ON public.reels TO anon;
GRANT SELECT, INSERT, UPDATE, DELETE ON public.reels TO authenticated;
GRANT ALL ON public.reels TO service_role;
ALTER TABLE public.reels ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Public published reels viewable by anyone"
  ON public.reels FOR SELECT
  TO anon
  USING (status = 'published' AND visibility = 'public');

CREATE POLICY "Users view public, unlisted, or own reels"
  ON public.reels FOR SELECT
  TO authenticated
  USING (
    auth.uid() = creator_id
    OR (status = 'published' AND visibility IN ('public', 'unlisted'))
  );

CREATE POLICY "Creators insert their own reels"
  ON public.reels FOR INSERT
  TO authenticated
  WITH CHECK (auth.uid() = creator_id);

CREATE POLICY "Creators update their own reels"
  ON public.reels FOR UPDATE
  TO authenticated
  USING (auth.uid() = creator_id)
  WITH CHECK (auth.uid() = creator_id);

CREATE POLICY "Creators delete their own reels"
  ON public.reels FOR DELETE
  TO authenticated
  USING (auth.uid() = creator_id);

-- RLS: reel_likes
GRANT SELECT, INSERT, DELETE ON public.reel_likes TO authenticated;
GRANT ALL ON public.reel_likes TO service_role;
ALTER TABLE public.reel_likes ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users view their own reel likes"
  ON public.reel_likes FOR SELECT
  TO authenticated
  USING (auth.uid() = user_id);

CREATE POLICY "Users insert their own reel likes"
  ON public.reel_likes FOR INSERT
  TO authenticated
  WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users delete their own reel likes"
  ON public.reel_likes FOR DELETE
  TO authenticated
  USING (auth.uid() = user_id);

-- Supabase Storage bucket for Reel audio/video/thumbnails (50 MB cap per object)
INSERT INTO storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
VALUES (
  'reels-media',
  'reels-media',
  true,
  52428800,
  ARRAY['video/mp4', 'video/webm', 'audio/mpeg', 'audio/mp4', 'audio/wav', 'audio/ogg', 'audio/webm', 'image/jpeg', 'image/png', 'image/webp']
)
ON CONFLICT (id) DO NOTHING;

DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_policies
    WHERE schemaname = 'storage' AND tablename = 'objects' AND policyname = 'Public read access for reels-media'
  ) THEN
    CREATE POLICY "Public read access for reels-media"
      ON storage.objects FOR SELECT
      TO public
      USING (bucket_id = 'reels-media');
  END IF;

  IF NOT EXISTS (
    SELECT 1 FROM pg_policies
    WHERE schemaname = 'storage' AND tablename = 'objects' AND policyname = 'Users upload own reels-media'
  ) THEN
    CREATE POLICY "Users upload own reels-media"
      ON storage.objects FOR INSERT
      TO authenticated
      WITH CHECK (
        bucket_id = 'reels-media'
        AND (storage.foldername(name))[1] = auth.uid()::text
      );
  END IF;

  IF NOT EXISTS (
    SELECT 1 FROM pg_policies
    WHERE schemaname = 'storage' AND tablename = 'objects' AND policyname = 'Users update own reels-media'
  ) THEN
    CREATE POLICY "Users update own reels-media"
      ON storage.objects FOR UPDATE
      TO authenticated
      USING (
        bucket_id = 'reels-media'
        AND (storage.foldername(name))[1] = auth.uid()::text
      );
  END IF;

  IF NOT EXISTS (
    SELECT 1 FROM pg_policies
    WHERE schemaname = 'storage' AND tablename = 'objects' AND policyname = 'Users delete own reels-media'
  ) THEN
    CREATE POLICY "Users delete own reels-media"
      ON storage.objects FOR DELETE
      TO authenticated
      USING (
        bucket_id = 'reels-media'
        AND (storage.foldername(name))[1] = auth.uid()::text
      );
  END IF;
END $$;


-- ============================================================================
-- D. SONG LYRICS CACHE
-- ============================================================================

CREATE TABLE IF NOT EXISTS public.song_lyrics_cache (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  track_id TEXT NOT NULL CHECK (char_length(btrim(track_id)) > 0),
  source_language TEXT NOT NULL DEFAULT 'auto',
  target_language TEXT NOT NULL DEFAULT 'en',
  original_lyrics TEXT NOT NULL,
  translated_lyrics TEXT,
  -- Timestamped LRC lines + phonetic transliterations
  lrc_lines JSONB NOT NULL DEFAULT '[]'::jsonb,
  translation_metadata JSONB NOT NULL DEFAULT '{}'::jsonb,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  expires_at TIMESTAMPTZ,
  CONSTRAINT song_lyrics_cache_track_lang_unique UNIQUE (track_id, target_language)
);

COMMENT ON TABLE public.song_lyrics_cache IS 'Deduplicated cache of timestamped lyrics and AI translations keyed by (track_id, target_language). Writes restricted to service_role.';

CREATE INDEX IF NOT EXISTS idx_song_lyrics_cache_track
  ON public.song_lyrics_cache(track_id, target_language);
CREATE INDEX IF NOT EXISTS idx_song_lyrics_cache_expires
  ON public.song_lyrics_cache(expires_at) WHERE expires_at IS NOT NULL;

DROP TRIGGER IF EXISTS update_song_lyrics_cache_updated_at ON public.song_lyrics_cache;
CREATE TRIGGER update_song_lyrics_cache_updated_at
  BEFORE UPDATE ON public.song_lyrics_cache
  FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();

-- Read-only for clients; writes strictly via server/service_role to prevent cache poisoning.
GRANT SELECT ON public.song_lyrics_cache TO anon, authenticated;
GRANT ALL ON public.song_lyrics_cache TO service_role;
ALTER TABLE public.song_lyrics_cache ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Anyone can read cached lyrics"
  ON public.song_lyrics_cache FOR SELECT
  TO anon, authenticated
  USING (true);


-- ============================================================================
-- E. ACADEMY PROGRESS
-- ============================================================================

CREATE TABLE IF NOT EXISTS public.academy_progress (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  course_slug TEXT NOT NULL CHECK (char_length(btrim(course_slug)) > 0),
  lesson_slug TEXT NOT NULL CHECK (char_length(btrim(lesson_slug)) > 0),
  status TEXT NOT NULL DEFAULT 'in_progress' CHECK (status IN ('not_started', 'in_progress', 'completed')),
  progress_pct NUMERIC(5,2) NOT NULL DEFAULT 0 CHECK (progress_pct >= 0 AND progress_pct <= 100),
  practice_sessions INT NOT NULL DEFAULT 0 CHECK (practice_sessions >= 0),
  pitch_accuracy_pct NUMERIC(5,2) CHECK (
    pitch_accuracy_pct IS NULL OR (pitch_accuracy_pct >= 0 AND pitch_accuracy_pct <= 100)
  ),
  best_pitch_accuracy_pct NUMERIC(5,2) CHECK (
    best_pitch_accuracy_pct IS NULL OR (best_pitch_accuracy_pct >= 0 AND best_pitch_accuracy_pct <= 100)
  ),
  streak_days INT NOT NULL DEFAULT 0 CHECK (streak_days >= 0),
  metadata JSONB NOT NULL DEFAULT '{}'::jsonb,
  last_practiced_at TIMESTAMPTZ,
  completed_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  UNIQUE (user_id, course_slug, lesson_slug)
);

COMMENT ON TABLE public.academy_progress IS 'Tracks per-user course/lesson completion, practice sessions, pitch accuracy, and learning streaks.';

CREATE INDEX IF NOT EXISTS idx_academy_progress_user
  ON public.academy_progress(user_id, updated_at DESC);
CREATE INDEX IF NOT EXISTS idx_academy_progress_course
  ON public.academy_progress(user_id, course_slug);

DROP TRIGGER IF EXISTS update_academy_progress_updated_at ON public.academy_progress;
CREATE TRIGGER update_academy_progress_updated_at
  BEFORE UPDATE ON public.academy_progress
  FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();

GRANT SELECT, INSERT, UPDATE, DELETE ON public.academy_progress TO authenticated;
GRANT ALL ON public.academy_progress TO service_role;
ALTER TABLE public.academy_progress ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users manage their own academy progress"
  ON public.academy_progress FOR ALL
  TO authenticated
  USING (auth.uid() = user_id)
  WITH CHECK (auth.uid() = user_id);


-- ============================================================================
-- F. GAME SCORES & LEADERBOARD VIEW
-- ============================================================================

CREATE TABLE IF NOT EXISTS public.game_scores (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  game_type TEXT NOT NULL CHECK (
    game_type IN (
      'pitch_sniper',
      'lyric_blitz',
      'guess_the_song',
      'piano_tiles',
      'rhythm_battle',
      'album_puzzle',
      'beat_tap'
    )
  ),
  score INT NOT NULL CHECK (score >= 0),
  xp_earned INT NOT NULL DEFAULT 0 CHECK (xp_earned >= 0),
  difficulty TEXT NOT NULL DEFAULT 'medium' CHECK (difficulty IN ('easy', 'medium', 'hard', 'expert')),
  completion_status TEXT NOT NULL DEFAULT 'completed' CHECK (completion_status IN ('completed', 'abandoned', 'timed_out')),
  duration_seconds INT CHECK (duration_seconds IS NULL OR duration_seconds >= 0),
  metadata JSONB NOT NULL DEFAULT '{}'::jsonb,
  submitted_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

COMMENT ON TABLE public.game_scores IS 'Immutable music mini-game score submissions used for XP tracking and leaderboards.';

CREATE INDEX IF NOT EXISTS idx_game_scores_leaderboard
  ON public.game_scores(game_type, difficulty, score DESC, submitted_at ASC);
CREATE INDEX IF NOT EXISTS idx_game_scores_user
  ON public.game_scores(user_id, submitted_at DESC);

-- Scores are append-only for users (no UPDATE granted) so users cannot tamper with submitted scores.
GRANT SELECT, INSERT, DELETE ON public.game_scores TO authenticated;
GRANT ALL ON public.game_scores TO service_role;
ALTER TABLE public.game_scores ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Authenticated users view game scores for leaderboards"
  ON public.game_scores FOR SELECT
  TO authenticated
  USING (true);

CREATE POLICY "Users submit only their own game scores"
  ON public.game_scores FOR INSERT
  TO authenticated
  WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users delete only their own game scores"
  ON public.game_scores FOR DELETE
  TO authenticated
  USING (auth.uid() = user_id);

-- Leaderboard view joining profiles using SECURITY INVOKER so RLS applies per caller
CREATE OR REPLACE VIEW public.game_leaderboard
WITH (security_invoker = true)
AS
SELECT
  gs.id,
  gs.user_id,
  COALESCE(p.display_name, p.username, 'Swara Player') AS player_name,
  p.avatar_url,
  gs.game_type,
  gs.difficulty,
  gs.score,
  gs.xp_earned,
  gs.completion_status,
  gs.duration_seconds,
  gs.submitted_at,
  RANK() OVER (
    PARTITION BY gs.game_type, gs.difficulty
    ORDER BY gs.score DESC, gs.submitted_at ASC
  )::INT AS rank
FROM public.game_scores gs
LEFT JOIN public.profiles p ON p.id = gs.user_id
WHERE gs.completion_status = 'completed';

GRANT SELECT ON public.game_leaderboard TO authenticated, service_role;


-- ============================================================================
-- FUNCTION EXECUTE HARDENING (matching 20260707043956 hardening pattern)
-- ============================================================================

REVOKE ALL ON FUNCTION public.can_view_harmony_room(UUID, UUID) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.can_view_harmony_room(UUID, UUID) TO authenticated, service_role;

REVOKE ALL ON FUNCTION public.can_participate_in_harmony_room(UUID, UUID) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.can_participate_in_harmony_room(UUID, UUID) TO authenticated, service_role;

REVOKE ALL ON FUNCTION public.is_harmony_room_host(UUID, UUID) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.is_harmony_room_host(UUID, UUID) TO authenticated, service_role;

REVOKE ALL ON FUNCTION public.handle_harmony_room_lifecycle() FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.handle_harmony_room_lifecycle() TO service_role;

REVOKE ALL ON FUNCTION public.handle_harmony_room_created() FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.handle_harmony_room_created() TO service_role;

REVOKE ALL ON FUNCTION public.sync_room_listener_count() FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.sync_room_listener_count() TO service_role;

REVOKE ALL ON FUNCTION public.enforce_room_participant_capacity() FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.enforce_room_participant_capacity() TO service_role;

REVOKE ALL ON FUNCTION public.sync_reel_likes_count() FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.sync_reel_likes_count() TO service_role;

REVOKE ALL ON FUNCTION public.join_harmony_room(UUID, TEXT) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.join_harmony_room(UUID, TEXT) TO authenticated, service_role;

REVOKE ALL ON FUNCTION public.leave_harmony_room(UUID) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.leave_harmony_room(UUID) TO authenticated, service_role;

REVOKE ALL ON FUNCTION public.upvote_room_queue_item(UUID) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.upvote_room_queue_item(UUID) TO authenticated, service_role;

REVOKE ALL ON FUNCTION public.toggle_reel_like(UUID) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.toggle_reel_like(UUID) TO authenticated, service_role;


-- ============================================================================
-- SUPABASE REALTIME PUBLICATION
-- ============================================================================

DO $$
BEGIN
  IF EXISTS (SELECT 1 FROM pg_publication WHERE pubname = 'supabase_realtime') THEN
    BEGIN
      ALTER PUBLICATION supabase_realtime ADD TABLE public.harmony_rooms;
    EXCEPTION WHEN duplicate_object THEN NULL;
    END;
    BEGIN
      ALTER PUBLICATION supabase_realtime ADD TABLE public.room_queue_items;
    EXCEPTION WHEN duplicate_object THEN NULL;
    END;
    BEGIN
      ALTER PUBLICATION supabase_realtime ADD TABLE public.room_participants;
    EXCEPTION WHEN duplicate_object THEN NULL;
    END;
    BEGIN
      ALTER PUBLICATION supabase_realtime ADD TABLE public.reels;
    EXCEPTION WHEN duplicate_object THEN NULL;
    END;
  END IF;
END $$;
