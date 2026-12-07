import React, { createContext, useContext, useEffect, useState } from 'react'
import { supabase } from '../supabaseClient'
import { applyPalette } from '../lib/theme'

const AuthContext = createContext({})

export const AuthProvider = ({ children }) => {
  const [user, setUser] = useState(null)
  const [profile, setProfile] = useState(null)
  const [loading, setLoading] = useState(true)
  const [moduleVisibility, setModuleVisibility] = useState({
    devocional: false,
    archive: false,
    misiones: false,
    escuela: false,
    deportes: false,
    recursos: false,
    calendario: false
  })
  const [churchSettings, setChurchSettings] = useState(null)

  const fetchSettings = async () => {
    try {
      const { data, error } = await supabase.from('church_settings').select('*').eq('id', 1).single()
      if (!error && data) {
        setChurchSettings(data)
      } else {
        // Fallback
        setChurchSettings({
          name: 'Vida Nueva',
          logo_url: '/logo-ibvn.png',
          address: 'Santiago, Chile',
          phone: '',
          email: '',
          social_facebook: '',
          social_instagram: '',
          social_youtube: '',
          mayordomo_name: '',
          calendar_url: '',
          show_devotional_streak: true
        })
      }
    } catch (err) {
      console.warn('Error fetching church settings:', err.message)
    }
  }

  const fetchVisibility = async () => {
    try {
      const { data, error } = await supabase
        .from('module_visibility')
        .select('*')
      if (!error && data) {
        const dict = {}
        data.forEach(item => {
          dict[item.module_key] = item.is_public
        })
        setModuleVisibility(dict)
      }
    } catch (err) {
      console.warn('Error fetching module visibility:', err.message)
    }
  }

  const fetchProfile = async (userId) => {
    try {
      try {
        await supabase.rpc('ensure_profile_exists')
      } catch (rpcErr) { }

      let { data, error } = await supabase
        .from('profiles')
        .select('*, cargo, celulas:celula_id(nombre), ministerios:ministerio_id(nombre)')
        .eq('id', userId)
        .single()

      if (error) {
        if (error.code === 'PGRST116') {
          try {
            const { data: { user: authUser } } = await supabase.auth.getUser()
            if (authUser) {
              const { data: fallbackProfile, error: insertError } = await supabase
                .from('profiles')
                .insert({
                  id: userId,
                  email: authUser.email,
                  nombre: authUser.user_metadata?.nombre || authUser.user_metadata?.name || 'Miembro Nuevo',
                  tel: authUser.user_metadata?.tel || '',
                  whatsapp_optin: authUser.user_metadata?.whatsapp_optin === true,
                  whatsapp_optin_date: authUser.user_metadata?.whatsapp_optin
                    ? authUser.user_metadata?.whatsapp_optin_date || new Date().toISOString()
                    : null,
                  rol: 'visita'
                })
                .select('*, cargo, celulas:celula_id(nombre), ministerios:ministerio_id(nombre)')
                .single()

              if (!insertError && fallbackProfile) {
                setProfile(fallbackProfile)
                await supabase.from('spiritual_records').insert({ user_id: userId })
                return
              }
            }
          } catch (fallbackErr) { }
        }
        setProfile(null)
      } else {
        // Auto-healing: Si el perfil existe pero no tenía teléfono guardado y auth.user tiene tel
        if ((!data.tel || data.tel.trim() === '') && userId) {
          try {
            const { data: { user: authUser } } = await supabase.auth.getUser()
            const metaTel = authUser?.user_metadata?.tel
            if (metaTel && metaTel.trim() !== '') {
              await supabase.from('profiles').update({ tel: metaTel }).eq('id', userId)
              data.tel = metaTel
            }
          } catch (healErr) { }
        }

        setProfile(data)
        if (data?.theme_palette) {
          applyPalette(data.theme_palette, true)
        }
      }
    } catch (err) {
      console.error(err)
      setProfile(null)
    }
  }

  const updateDynamicManifestAndMetadata = (settings) => {
    if (!settings) return

    // 1. Title & Meta description
    document.title = `${settings.name || 'Vida Nueva'} App`

    const metaDesc = document.querySelector('meta[name="description"]')
    if (metaDesc) {
      metaDesc.setAttribute('content', `Aplicación oficial de ${settings.name || 'Vida Nueva'}.`)
    }

    // 2. Favicon & Apple Icon
    const iconUrl = settings?.logo_url || '/logo-ibvn.png'
    const favicon = document.querySelector('link[rel="icon"]')
    if (favicon) favicon.setAttribute('href', iconUrl)

    const appleIcon = document.querySelector('link[rel="apple-touch-icon"]')
    if (appleIcon) appleIcon.setAttribute('href', iconUrl)
  }

  useEffect(() => {
    if (churchSettings) {
      updateDynamicManifestAndMetadata(churchSettings)
    }
  }, [churchSettings])

  useEffect(() => {
    let activeSubscription = null
    let currentUserId = null

    const initApp = async () => {
      try {
        await Promise.all([
          fetchVisibility(),
          fetchSettings()
        ])
        const { data: { session } } = await supabase.auth.getSession()
        if (session) {
          currentUserId = session.user.id
          setUser(session.user)
          await fetchProfile(session.user.id)
        } else {
          currentUserId = null
          setUser(null)
          setProfile(null)
        }

        // Registrar el listener de cambio de sesión solo después de que se carguen los ajustes
        const { data } = supabase.auth.onAuthStateChange(
          (event, session) => {
            if (event === 'SIGNED_IN' || event === 'SIGNED_OUT' || event === 'USER_UPDATED' || event === 'PASSWORD_RECOVERY') {
              const nextUserId = session?.user?.id || null
              const isSameUser = Boolean(currentUserId && nextUserId && currentUserId === nextUserId)

              // Si es el mismo usuario regresando a la pestaña, actualizar en silencio sin desmontar formularios
              if (isSameUser && event !== 'PASSWORD_RECOVERY') {
                setUser((prev) => (prev?.id === session.user.id ? prev : session.user))
                fetchProfile(session.user.id)
                return
              }

              setLoading(true)
              currentUserId = nextUserId
              if (session) {
                setUser(session.user)
                window.setTimeout(() => {
                  fetchProfile(session.user.id).finally(() => setLoading(false))
                }, 0)
              } else {
                setUser(null)
                setProfile(null)
                setLoading(false)
              }
            }
          }
        )
        activeSubscription = data.subscription
      } catch (err) {
        console.error('Error during initApp:', err)
        setUser(null)
        setProfile(null)
      } finally {
        setLoading(false)
      }
    }

    initApp()

    const handleVisibilityChange = async () => {
      if (document.visibilityState === 'visible') {
        fetchVisibility()
        fetchSettings()
        const { data: { session } } = await supabase.auth.getSession()
        if (session) {
          fetchProfile(session.user.id)
        }
      }
    }

    window.addEventListener('visibilitychange', handleVisibilityChange)
    window.addEventListener('focus', handleVisibilityChange)

    return () => {
      activeSubscription?.unsubscribe()
      window.removeEventListener('visibilitychange', handleVisibilityChange)
      window.removeEventListener('focus', handleVisibilityChange)
    }
  }, [])

  const register = async (emailOrObj, password, nombre, tel, whatsappOptin = false) => {
    let emailVal = emailOrObj
    let passVal = password
    let nomVal = nombre
    let telVal = tel
    let whatsappOptinVal = whatsappOptin
    let privacyConsentVal = false
    let isAdultOrAuthorizedVal = false
    let privacyPolicyVersionVal = '2026-12-v1'

    if (typeof emailOrObj === 'object' && emailOrObj !== null) {
      emailVal = emailOrObj.email
      passVal = emailOrObj.password
      nomVal = emailOrObj.nombre
      telVal = emailOrObj.tel
      whatsappOptinVal = emailOrObj.whatsappOptin || false
      privacyConsentVal = emailOrObj.privacyConsent === true
      isAdultOrAuthorizedVal = emailOrObj.isAdultOrAuthorized === true
      privacyPolicyVersionVal = emailOrObj.privacyPolicyVersion || '2026-12-v1'
    }

    const normalizedEmail = String(emailVal || '').trim().toLowerCase()
    const normalizedNombre = String(nomVal || '').trim()
    const normalizedTel = String(telVal || '').trim()
    const optin = Boolean(whatsappOptinVal)

    const response = await fetch('/api/register', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        email: normalizedEmail,
        password: passVal,
        nombre: normalizedNombre,
        tel: normalizedTel,
        whatsappOptin: optin,
        privacyConsent: privacyConsentVal,
        isAdultOrAuthorized: isAdultOrAuthorizedVal,
        privacyPolicyVersion: privacyPolicyVersionVal
      })
    })

    const contentType = response.headers.get('content-type') || ''
    const isJson = contentType.includes('application/json')
    const result = isJson ? await response.json() : null

    // En desarrollo local con Vite sin `vercel dev`, /api/register no está montado y devuelve HTML/404.
    if (import.meta.env.DEV && !isJson) {
      console.warn('Endpoint /api/register no disponible en Vite local; usando fallback supabase.auth.signUp.')
      const nowIso = new Date().toISOString()
      const { data, error } = await supabase.auth.signUp({
        email: normalizedEmail,
        password: passVal,
        options: {
          emailRedirectTo: `${window.location.origin}/login`,
          data: {
            nombre: normalizedNombre,
            tel: normalizedTel,
            whatsapp_optin: optin,
            whatsapp_optin_date: optin ? nowIso : null,
            privacy_consent: privacyConsentVal,
            privacy_consent_date: privacyConsentVal ? nowIso : null,
            privacy_policy_version: privacyPolicyVersionVal,
            is_adult_or_authorized: isAdultOrAuthorizedVal,
            rol: 'visita'
          }
        }
      })
      if (error) throw error
      if (data?.user && Array.isArray(data.user.identities) && data.user.identities.length === 0) {
        throw new Error('Ya existe una cuenta registrada con este correo electrónico. Intenta iniciar sesión.')
      }
      return {
        ...data,
        autoLoggedIn: Boolean(data?.session)
      }
    }

    if (!response.ok || !result?.success) {
      throw new Error(result?.error || 'No se pudo crear la cuenta. Inténtalo nuevamente.')
    }

    const { data: signInData, error: signInError } = await supabase.auth.signInWithPassword({
      email: normalizedEmail,
      password: passVal
    })

    if (signInError) {
      console.warn('Cuenta creada, pero no se pudo iniciar sesión automáticamente:', signInError.message)
      return {
        user: result.user || null,
        session: null,
        autoLoggedIn: false
      }
    }

    return {
      ...signInData,
      autoLoggedIn: true
    }
  }

  const login = async (email, password) => {
    const { data, error } = await supabase.auth.signInWithPassword({ email, password })
    if (error) throw error
    return data
  }

  const sendMagicLink = async (email) => {
    const { data, error } = await supabase.auth.signInWithOtp({
      email,
      options: { emailRedirectTo: `${window.location.origin}/login` }
    })
    if (error) throw error
    return data
  }

  const resetPassword = async (email) => {
    const { data, error } = await supabase.auth.resetPasswordForEmail(email, {
      redirectTo: `${window.location.origin}/reset-password`
    })
    if (error) throw error
    return data
  }

  const logout = async () => {
    const { error } = await supabase.auth.signOut()
    if (error) throw error
    setUser(null)
    setProfile(null)
  }

  const updateProfileData = async (updates) => {
    if (!user) return
    const { data, error } = await supabase
      .from('profiles')
      .update(updates)
      .eq('id', user.id)
      .select('*, cargo, celulas:celula_id(nombre), ministerios:ministerio_id(nombre)')
      .single()

    if (error) throw error
    setProfile(data)
    return data
  }

  const value = {
    user,
    profile,
    loading,
    login,
    sendMagicLink,
    register,
    logout,
    resetPassword,
    updateProfile: updateProfileData,
    rol: profile?.rol || (user ? 'visita' : 'invitado'),
    isPastorAdmin: profile?.rol === 'pastor_admin',
    isLider: profile?.rol === 'lider' || profile?.rol === 'pastor_admin',
    isMiembro: profile?.rol === 'miembro' || profile?.rol === 'lider' || profile?.rol === 'pastor_admin',
    isVisita: profile?.rol === 'visita' || !profile?.rol,
    moduleVisibility,
    refreshVisibility: fetchVisibility,
    churchSettings,
    fetchSettings,
    refreshProfile: () => user && fetchProfile(user.id)
  }

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>
}

export const useAuth = () => useContext(AuthContext)
