const API_URL = import.meta.env.VITE_API_URL

// Get execution history
export const getExecutions = async (page = 1) => {
  const token = sessionStorage.getItem('access_token')

  if (!token) {
    throw new Error('Please log in first')
  }

  const response = await fetch(
    `${API_URL}/api/executions?page=${page}`,
    {
      headers: {
        Authorization: `Bearer ${token}`
      }
    }
  )

  const result = await response.json()

  if (!response.ok) {
    throw new Error(
      result.message || 'Could not fetch execution history'
    )
  }

  return result
}

// Get execution details
export const getExecution = async (id) => {
  const token = sessionStorage.getItem('access_token')

  if (!token) {
    throw new Error('Please log in first')
  }

  const response = await fetch(
    `${API_URL}/api/executions/${id}`,
    {
      headers: {
        Authorization: `Bearer ${token}`
      }
    }
  )

  const result = await response.json()

  if (!response.ok) {
    throw new Error(
      result.message || 'Could not fetch execution details'
    )
  }

  return result.execution
}