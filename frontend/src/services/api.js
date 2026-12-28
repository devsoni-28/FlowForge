const API_URL = import.meta.env.VITE_API_URL

export const checkBackendHealth = async () => {
  try {
    const response = await fetch(`${API_URL}/health`)

    if (!response.ok) {
      throw new Error('Backend request failed')
    }

    return await response.json()
  } catch (error) {
    console.error('API Error:', error.message)
    throw error
  }
}