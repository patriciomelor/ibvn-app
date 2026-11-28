-- Permite registrar una acción concreta escrita por el usuario en cada devocional
ALTER TABLE public.devotional_journal
  ADD COLUMN IF NOT EXISTS accion_personal TEXT DEFAULT '';

CREATE OR REPLACE FUNCTION public.completar_devocional(
    p_devocional_id BIGINT,
    p_apreciacion TEXT DEFAULT '',
    p_cambios TEXT DEFAULT '',
    p_oracion_personal TEXT DEFAULT '',
    p_gratitud_1 TEXT DEFAULT '',
    p_gratitud_2 TEXT DEFAULT '',
    p_gratitud_3 TEXT DEFAULT '',
    p_accion_completada BOOLEAN DEFAULT FALSE,
    p_accion_personal TEXT DEFAULT ''
)
RETURNS VOID SECURITY DEFINER AS $$
DECLARE
    v_user_id UUID;
    v_hoy DATE;
    v_ultimo_completado DATE;
    v_racha_actual INTEGER;
    v_racha_maxima INTEGER;
    v_puntos INTEGER;
    v_ya_existia BOOLEAN;
    v_apreciacion_final TEXT;
    v_cambios_final TEXT;
BEGIN
    v_user_id := auth.uid();
    v_hoy := (timezone('America/Santiago', now()))::date;

    IF v_user_id IS NULL THEN
        RAISE EXCEPTION 'Usuario no autenticado';
    END IF;

    IF COALESCE(p_apreciacion, '') = '' AND (
        COALESCE(p_gratitud_1, '') <> '' OR
        COALESCE(p_gratitud_2, '') <> '' OR
        COALESCE(p_gratitud_3, '') <> ''
    ) THEN
        v_apreciacion_final := CONCAT_WS(E'\n',
            NULLIF(CONCAT('1. ', p_gratitud_1), '1. '),
            NULLIF(CONCAT('2. ', p_gratitud_2), '2. '),
            NULLIF(CONCAT('3. ', p_gratitud_3), '3. ')
        );
    ELSE
        v_apreciacion_final := COALESCE(p_apreciacion, '');
    END IF;

    IF COALESCE(p_cambios, '') = '' AND p_accion_completada THEN
        v_cambios_final := 'Acción diaria realizada';
    ELSE
        v_cambios_final := COALESCE(p_cambios, '');
    END IF;

    SELECT EXISTS(
        SELECT 1 FROM public.devotional_journal
        WHERE user_id = v_user_id AND devocional_id = p_devocional_id
    ) INTO v_ya_existia;

    INSERT INTO public.devotional_journal (
        user_id,
        devocional_id,
        apreciacion,
        cambios,
        oracion_personal,
        gratitud_1,
        gratitud_2,
        gratitud_3,
        accion_completada,
        accion_personal,
        created_at
    )
    VALUES (
        v_user_id,
        p_devocional_id,
        v_apreciacion_final,
        v_cambios_final,
        COALESCE(p_oracion_personal, ''),
        COALESCE(p_gratitud_1, ''),
        COALESCE(p_gratitud_2, ''),
        COALESCE(p_gratitud_3, ''),
        COALESCE(p_accion_completada, FALSE),
        COALESCE(p_accion_personal, ''),
        now()
    )
    ON CONFLICT (user_id, devocional_id) DO UPDATE SET
        apreciacion = EXCLUDED.apreciacion,
        cambios = EXCLUDED.cambios,
        oracion_personal = EXCLUDED.oracion_personal,
        gratitud_1 = EXCLUDED.gratitud_1,
        gratitud_2 = EXCLUDED.gratitud_2,
        gratitud_3 = EXCLUDED.gratitud_3,
        accion_completada = EXCLUDED.accion_completada,
        accion_personal = EXCLUDED.accion_personal,
        created_at = now();

    IF NOT v_ya_existia THEN
        SELECT racha_actual, racha_maxima, ultimo_devocional_completado_fecha
        INTO v_racha_actual, v_racha_maxima, v_ultimo_completado
        FROM public.profiles
        WHERE id = v_user_id;

        v_racha_actual := COALESCE(v_racha_actual, 0);
        v_racha_maxima := COALESCE(v_racha_maxima, 0);

        IF v_ultimo_completado IS NULL OR v_ultimo_completado < v_hoy - 1 THEN
            v_racha_actual := 1;
        ELSIF v_ultimo_completado = v_hoy - 1 THEN
            v_racha_actual := v_racha_actual + 1;
        END IF;

        v_racha_maxima := GREATEST(v_racha_maxima, v_racha_actual);
        v_puntos := COALESCE((SELECT puntos_totales FROM public.profiles WHERE id = v_user_id), 0) + 10;

        UPDATE public.profiles
        SET racha_actual = v_racha_actual,
            racha_maxima = v_racha_maxima,
            puntos_totales = v_puntos,
            ultimo_devocional_completado_fecha = v_hoy
        WHERE id = v_user_id;
    END IF;
END;
$$ LANGUAGE plpgsql;
