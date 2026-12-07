export const PASSWORD_MIN_LENGTH = 8
export const PASSWORD_MAX_LENGTH = 12

export function getPasswordRequirements(password) {
  return {
    validLength: password.length >= PASSWORD_MIN_LENGTH && password.length <= PASSWORD_MAX_LENGTH,
    hasUppercase: /[A-Z]/.test(password),
    hasSpecialCharacter: /[^A-Za-z0-9]/.test(password)
  }
}

export function getPasswordError(password) {
  const { validLength, hasUppercase, hasSpecialCharacter } = getPasswordRequirements(password)

  if (!validLength) return 'La contraseña debe tener entre 8 y 12 caracteres.'
  if (!hasUppercase) return 'La contraseña debe incluir al menos una letra mayúscula.'
  if (!hasSpecialCharacter) return 'La contraseña debe incluir al menos un carácter especial.'

  return ''
}
