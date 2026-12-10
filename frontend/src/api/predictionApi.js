// Single place where the frontend talks to the Flask REST API.
// Pages call these functions; none of them use fetch directly.

const BASE_URL = (import.meta.env.VITE_API_URL || '/api').replace(/\/$/, '')

export class ApiError extends Error {
  constructor(message, status) {
    super(message)
    this.status = status
  }
}

async function request(path, options = {}) {
  let response
  try {
    response = await fetch(`${BASE_URL}${path}`, {
      headers: { 'Content-Type': 'application/json' },
      ...options,
    })
  } catch {
    throw new ApiError('Cannot reach the prediction server. Is the Flask backend running on port 5000?', 0)
  }

  if (response.status === 204) return null

  const text = await response.text()
  let data = null
  try {
    data = text ? JSON.parse(text) : null
  } catch {
    data = null
  }

  if (!response.ok) {
    if (response.status >= 500 && !data?.error) {
      throw new ApiError('Cannot reach the prediction server. Is the Flask backend running on port 5000?', response.status)
    }
    throw new ApiError(data?.error || `Request failed (${response.status})`, response.status)
  }
  return data
}

/** POST /predict -> { id, prediction, label, probability } */
export function predict(student) {
  return request('/predict', { method: 'POST', body: JSON.stringify(student) })
}

/** GET /predictions -> saved predictions, newest first */
export function getPredictions() {
  return request('/predictions')
}

/** DELETE /predictions/:id */
export function deletePrediction(id) {
  return request(`/predictions/${id}`, { method: 'DELETE' })
}

/** GET /model/status -> { mode: "keras" | "mock", load_error } */
export function getModelStatus() {
  return request('/model/status')
}
