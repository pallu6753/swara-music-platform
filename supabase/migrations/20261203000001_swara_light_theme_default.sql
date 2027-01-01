-- Swara Airy Studio: make light mode the default theme for new user_settings rows.
ALTER TABLE public.user_settings
  ALTER COLUMN theme SET DEFAULT 'light';
