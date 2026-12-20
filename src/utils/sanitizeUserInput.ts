export function sanitizeUserInput(value: string, maxLength = 2000) {
  return Array.from(value.replace(/<[^>]*>/g, ''))
    .filter((character) => {
      const code = character.charCodeAt(0)
      return !(code <= 8 || code === 11 || code === 12 || (code >= 14 && code <= 31) || code === 127)
    })
    .join('')
    .slice(0, maxLength)
}
