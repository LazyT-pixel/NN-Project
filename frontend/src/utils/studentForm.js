import { FIELDS, FIELD_ORDER } from '../constants/fields'

/**
 * Validates the form and builds the POST /predict body.
 * Same rules as backend/services/validation.py, so most mistakes are caught
 * before the request is sent. Returns { errors, payload }.
 */
export function buildPayload(form, missing) {
  const errors = {}
  const payload = {}

  for (const name of FIELD_ORDER) {
    const spec = FIELDS[name]
    const raw = String(form[name] ?? '').trim()

    if (spec.optional && missing[name]) {
      payload[name] = null
      continue
    }
    if (raw === '') {
      if (spec.type === 'select') errors[name] = 'Please choose an option'
      else errors[name] = spec.optional ? 'Enter a value or tick the box below' : 'Required'
      continue
    }

    const value = Number(raw)
    if (!Number.isFinite(value)) {
      errors[name] = 'Must be a number'
      continue
    }
    if (spec.type === 'number' && (value < spec.min || value > spec.max)) {
      errors[name] = `Must be between ${spec.min} and ${spec.max}`
      continue
    }
    payload[name] = spec.type === 'select' ? Math.trunc(value) : value
  }

  return { errors, payload }
}
