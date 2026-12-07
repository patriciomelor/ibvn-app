-- =========================================================================
-- Migración MVP 17: Módulo de Actividades (ex Deportes), Mapa y Notificaciones PWA
-- Categorías: Ministerio, Deportes, Recreativo, Servicio, Evangelismo
-- Iglesia Bautista Vida Nueva, Santiago, Chile
-- =========================================================================

-- 1. EXTENDER TABLA sports_activities PARA ACTIVIDADES GENERALES CON MAPA Y LÍDER
ALTER TABLE public.sports_activities
  ADD COLUMN IF NOT EXISTS localidad TEXT,
  ADD COLUMN IF NOT EXISTS direccion TEXT,
  ADD COLUMN IF NOT EXISTS comuna TEXT,
  ADD COLUMN IF NOT EXISTS horario TEXT,
  ADD COLUMN IF NOT EXISTS lider_id UUID REFERENCES public.profiles(id) ON DELETE SET NULL,
  ADD COLUMN IF NOT EXISTS lider_nombre TEXT,
  ADD COLUMN IF NOT EXISTS lat DOUBLE PRECISION,
  ADD COLUMN IF NOT EXISTS lng DOUBLE PRECISION,
  ADD COLUMN IF NOT EXISTS maps_url TEXT,
  ADD COLUMN IF NOT EXISTS notify_whatsapp BOOLEAN NOT NULL DEFAULT FALSE,
  ADD COLUMN IF NOT EXISTS notify_pwa BOOLEAN NOT NULL DEFAULT TRUE;

-- Rellenar localidad a partir del campo legacy place en registros antiguos
UPDATE public.sports_activities
SET localidad = place
WHERE localidad IS NULL AND place IS NOT NULL;

-- 2. TABLA DE NOTIFICACIONES PWA / IN-APP PARA ACTIVIDADES Y COMUNICADOS
CREATE TABLE IF NOT EXISTS public.app_notifications (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  type TEXT NOT NULL DEFAULT 'actividad',
  category TEXT,
  title TEXT NOT NULL,
  body TEXT NOT NULL,
  url TEXT DEFAULT '/deportes',
  activity_id BIGINT REFERENCES public.sports_activities(id) ON DELETE CASCADE,
  created_by UUID REFERENCES public.profiles(id) ON DELETE SET NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

ALTER TABLE public.app_notifications ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Usuarios autenticados leen notificaciones" ON public.app_notifications;
DROP POLICY IF EXISTS "Líderes y pastores publican notificaciones" ON public.app_notifications;
DROP POLICY IF EXISTS "Líderes y pastores eliminan notificaciones" ON public.app_notifications;

CREATE POLICY "Usuarios autenticados leen notificaciones" ON public.app_notifications
  FOR SELECT USING (auth.uid() IS NOT NULL);

CREATE POLICY "Líderes y pastores publican notificaciones" ON public.app_notifications
  FOR INSERT WITH CHECK (
    EXISTS (
      SELECT 1 FROM public.profiles
      WHERE id = auth.uid() AND rol IN ('lider', 'pastor_admin')
    )
  );

CREATE POLICY "Líderes y pastores eliminan notificaciones" ON public.app_notifications
  FOR DELETE USING (
    EXISTS (
      SELECT 1 FROM public.profiles
      WHERE id = auth.uid() AND rol IN ('lider', 'pastor_admin')
    )
  );

-- 3. HABILITAR REALTIME PARA app_notifications (NOTIFICACIONES PWA EN VIVO)
DO $$
BEGIN
  ALTER PUBLICATION supabase_realtime ADD TABLE public.app_notifications;
EXCEPTION
  WHEN duplicate_object THEN NULL;
  WHEN undefined_object THEN NULL;
END $$;

-- 4. VISIBILIDAD PÚBLICA / SOLO MIEMBROS PARA ACTIVIDADES (module_visibility)
INSERT INTO public.module_visibility (module_key, label, is_public)
VALUES ('deportes', 'Actividades', FALSE)
ON CONFLICT (module_key) DO UPDATE SET label = 'Actividades';

DROP POLICY IF EXISTS "Permitir ver actividades a usuarios autenticados" ON public.sports_activities;
DROP POLICY IF EXISTS "Ver actividades según visibilidad pública o miembros" ON public.sports_activities;
CREATE POLICY "Ver actividades según visibilidad pública o miembros" ON public.sports_activities
  FOR SELECT USING (
    auth.uid() IS NOT NULL
    OR EXISTS (
      SELECT 1 FROM public.module_visibility
      WHERE module_key = 'deportes' AND is_public = TRUE
    )
  );

DROP POLICY IF EXISTS "Permitir ver inscripciones a usuarios autenticados" ON public.sports_registrations;
DROP POLICY IF EXISTS "Ver cupos de actividades según visibilidad" ON public.sports_registrations;
CREATE POLICY "Ver cupos de actividades según visibilidad" ON public.sports_registrations
  FOR SELECT USING (
    auth.uid() IS NOT NULL
    OR EXISTS (
      SELECT 1 FROM public.module_visibility
      WHERE module_key = 'deportes' AND is_public = TRUE
    )
  );
