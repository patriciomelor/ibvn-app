-- =========================================================================
-- Migración MVP 16: Cumplimiento Ley N° 21.719 (Protección de Datos Chile)
-- Trazabilidad de consentimientos, privacidad de teléfonos (fonos) y RLS
-- Iglesia Bautista Vida Nueva, Santiago, Chile
-- =========================================================================

-- 1. COLUMNAS DE CONSENTIMIENTO TRAZABLE EN PROFILES
ALTER TABLE public.profiles
  ADD COLUMN IF NOT EXISTS privacy_consent BOOLEAN NOT NULL DEFAULT FALSE,
  ADD COLUMN IF NOT EXISTS privacy_consent_date TIMESTAMPTZ,
  ADD COLUMN IF NOT EXISTS privacy_policy_version TEXT,
  ADD COLUMN IF NOT EXISTS analytics_consent BOOLEAN NOT NULL DEFAULT FALSE,
  ADD COLUMN IF NOT EXISTS analytics_consent_date TIMESTAMPTZ,
  ADD COLUMN IF NOT EXISTS is_adult_or_authorized BOOLEAN NOT NULL DEFAULT FALSE;

-- 2. ACTUALIZAR TRIGGER handle_new_user PARA GUARDAR CONSENTIMIENTOS DESDE REGISTRO
CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS trigger AS $$
DECLARE
  opted_in BOOLEAN := COALESCE((new.raw_user_meta_data->>'whatsapp_optin')::BOOLEAN, FALSE);
  priv_consent BOOLEAN := COALESCE((new.raw_user_meta_data->>'privacy_consent')::BOOLEAN, FALSE);
  adult_auth BOOLEAN := COALESCE((new.raw_user_meta_data->>'is_adult_or_authorized')::BOOLEAN, FALSE);
BEGIN
  INSERT INTO public.profiles (
    id,
    email,
    nombre,
    tel,
    whatsapp_optin,
    whatsapp_optin_date,
    privacy_consent,
    privacy_consent_date,
    privacy_policy_version,
    is_adult_or_authorized,
    rol
  )
  VALUES (
    new.id,
    new.email,
    COALESCE(new.raw_user_meta_data->>'nombre', new.raw_user_meta_data->>'name', 'Visita Nueva'),
    COALESCE(new.raw_user_meta_data->>'tel', ''),
    opted_in,
    CASE WHEN opted_in THEN COALESCE(
      (new.raw_user_meta_data->>'whatsapp_optin_date')::TIMESTAMPTZ,
      NOW()
    ) ELSE NULL END,
    priv_consent,
    CASE WHEN priv_consent THEN COALESCE(
      (new.raw_user_meta_data->>'privacy_consent_date')::TIMESTAMPTZ,
      NOW()
    ) ELSE NULL END,
    NULLIF(new.raw_user_meta_data->>'privacy_policy_version', ''),
    adult_auth,
    COALESCE(new.raw_user_meta_data->>'rol', 'visita')
  )
  ON CONFLICT (id) DO UPDATE SET
    tel = COALESCE(EXCLUDED.tel, profiles.tel),
    nombre = COALESCE(EXCLUDED.nombre, profiles.nombre),
    whatsapp_optin = EXCLUDED.whatsapp_optin,
    whatsapp_optin_date = EXCLUDED.whatsapp_optin_date,
    privacy_consent = COALESCE(EXCLUDED.privacy_consent, profiles.privacy_consent),
    privacy_consent_date = COALESCE(EXCLUDED.privacy_consent_date, profiles.privacy_consent_date),
    privacy_policy_version = COALESCE(EXCLUDED.privacy_policy_version, profiles.privacy_policy_version),
    is_adult_or_authorized = COALESCE(EXCLUDED.is_adult_or_authorized, profiles.is_adult_or_authorized);

  INSERT INTO public.spiritual_records (user_id)
  VALUES (new.id)
  ON CONFLICT DO NOTHING;

  RETURN new;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- 3. REFORZAR RLS EN PROFILES (PROTECCIÓN DE TELÉFONOS, DIRECCIONES Y DATOS SENSIBLES)
-- Elimina la política abierta que permitía a cualquier usuario autenticado leer teléfonos y datos de toda la congregación.
CREATE OR REPLACE FUNCTION public.is_lider_or_admin()
RETURNS BOOLEAN
LANGUAGE sql
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT EXISTS (
    SELECT 1
    FROM public.profiles
    WHERE id = auth.uid()
      AND rol IN ('lider', 'pastor_admin')
  );
$$;

CREATE OR REPLACE FUNCTION public.is_pastor_admin()
RETURNS BOOLEAN
LANGUAGE sql
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT EXISTS (
    SELECT 1
    FROM public.profiles
    WHERE id = auth.uid()
      AND rol = 'pastor_admin'
  );
$$;

DROP POLICY IF EXISTS "Lectura pública de perfiles" ON public.profiles;
DROP POLICY IF EXISTS "Permitir lectura de perfil propio" ON public.profiles;
DROP POLICY IF EXISTS "Permitir lectura de perfiles a líderes y pastores" ON public.profiles;

CREATE POLICY "Titular puede leer su propio perfil" ON public.profiles
  FOR SELECT USING (auth.uid() = id);

CREATE POLICY "Líderes y pastores pueden leer perfiles de la comunidad" ON public.profiles
  FOR SELECT USING (public.is_lider_or_admin());

-- 4. BITÁCORA DE RESPONSABILIDAD DEMOSTRABLE (ACCOUNTABILITY - LEY 21.719)
CREATE TABLE IF NOT EXISTS public.data_privacy_audit_log (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID REFERENCES auth.users(id) ON DELETE SET NULL,
  action TEXT NOT NULL,
  details JSONB DEFAULT '{}'::jsonb,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

ALTER TABLE public.data_privacy_audit_log ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Titular registra sus eventos de privacidad" ON public.data_privacy_audit_log;
DROP POLICY IF EXISTS "Pastores consultan bitácora de privacidad" ON public.data_privacy_audit_log;

CREATE POLICY "Titular registra sus eventos de privacidad" ON public.data_privacy_audit_log
  FOR INSERT WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Pastores consultan bitácora de privacidad" ON public.data_privacy_audit_log
  FOR SELECT USING (public.is_pastor_admin() OR auth.uid() = user_id);
