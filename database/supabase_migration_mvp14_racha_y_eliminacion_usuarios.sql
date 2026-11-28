-- Configuración para mostrar u ocultar la racha devocional.
ALTER TABLE public.church_settings
  ADD COLUMN IF NOT EXISTS show_devotional_streak BOOLEAN NOT NULL DEFAULT TRUE;
