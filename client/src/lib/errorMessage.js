export const getErrorMessage = (error, fallback) => {
  const validationErrors = error?.response?.data?.error

  if (validationErrors && typeof validationErrors === 'object') {
    const form = validationErrors.formErrors
    if (Array.isArray(form) && form.length) {
      return form.filter(Boolean).join(' ')
    }
    const fieldErrors = validationErrors.fieldErrors
    if (fieldErrors && typeof fieldErrors === 'object') {
      for (const msgs of Object.values(fieldErrors)) {
        if (Array.isArray(msgs) && msgs[0]) return msgs[0]
      }
    }
    const firstField = Object.keys(validationErrors).find((k) => !['formErrors', 'fieldErrors'].includes(k))
    const firstIssue = firstField ? validationErrors[firstField]?.[0] : null
    if (firstIssue) return firstIssue
  }

  return error?.response?.data?.message || error?.message || fallback
}
