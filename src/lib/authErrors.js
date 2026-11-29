export function getAuthErrorMessage(err, fallback = 'Ocurrió un error. Inténtalo nuevamente.') {
  const rawMessage = String(err?.message || '').trim()
  const lower = rawMessage.toLowerCase()
  const code = String(err?.code || '').toLowerCase()
  const status = Number(err?.status || 0)

  if (
    status === 429 ||
    code === 'over_email_send_rate_limit' ||
    code === 'over_request_rate_limit' ||
    lower.includes('rate limit') ||
    lower.includes('too many requests') ||
    lower.includes('only request this after')
  ) {
    return 'Se alcanzó el límite temporal de solicitudes. Espera unos minutos e inténtalo nuevamente.'
  }

  if (
    code === 'email_exists' ||
    code === 'user_already_exists' ||
    lower.includes('already registered') ||
    lower.includes('already exists')
  ) {
    return 'Ya existe una cuenta registrada con este correo electrónico. Intenta iniciar sesión.'
  }

  if (code === 'email_not_confirmed' || lower.includes('email not confirmed')) {
    return 'Tu correo aún no ha sido confirmado. Revisa tu bandeja de entrada o solicita ayuda al administrador.'
  }

  if (code === 'invalid_credentials' || lower.includes('invalid login credentials')) {
    return 'Credenciales inválidas. Verifica tu correo y contraseña.'
  }

  if (code === 'weak_password' || lower.includes('password should be at least')) {
    return 'La contraseña debe tener al menos 6 caracteres.'
  }

  if (lower.includes('failed to fetch') || lower.includes('networkerror')) {
    return 'No se pudo conectar con el servidor. Revisa tu conexión e inténtalo nuevamente.'
  }

  return rawMessage || fallback
}
