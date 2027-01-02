import { buildWorkflowPayload } from '../utils/workflowPayload'

const API_URL = import.meta.env.VITE_API_URL

// Login user
export const login = async (email, password) => {
  const response = await fetch(`${API_URL}/api/auth/login`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json'
    },
    body: JSON.stringify({ email, password })
  })

  const result = await response.json()

  if (!response.ok) {
    throw new Error(result.message || 'Login failed')
  }

  sessionStorage.setItem('access_token', result.token)

  return result
}

// Create workflow
export const createWorkflow = async (name, nodes, edges) => {
  const token = sessionStorage.getItem('access_token')

  if (!token) {
    throw new Error('Please log in first')
  }

  const payload = buildWorkflowPayload(nodes, edges)

  const response = await fetch(`${API_URL}/api/workflows`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${token}`
    },
    body: JSON.stringify({
      name,
      nodes: payload.nodes,
      edges: payload.edges
    })
  })

  const result = await response.json()

  if (!response.ok) {
    throw new Error(result.message || 'Could not save workflow')
  }

  return result.workflow
}

// Get all workflows
export const getWorkflows = async () => {
  const token = sessionStorage.getItem('access_token')

  if (!token) {
    throw new Error('Please log in first')
  }

  const response = await fetch(`${API_URL}/api/workflows`, {
    headers: {
      Authorization: `Bearer ${token}`
    }
  })

  const result = await response.json()

  if (!response.ok) {
    throw new Error(result.message || 'Could not fetch workflows')
  }

  return result.workflows
}

// Delete workflow
export const deleteWorkflow = async (id) => {
  const token = sessionStorage.getItem('access_token')

  if (!token) {
    throw new Error('Please log in first')
  }

  const response = await fetch(`${API_URL}/api/workflows/${id}`, {
    method: 'DELETE',
    headers: {
      Authorization: `Bearer ${token}`
    }
  })

  const result = await response.json()

  if (!response.ok) {
    throw new Error(result.message || 'Could not delete workflow')
  }

  return result
}

// Get a single workflow
export const getWorkflow = async (id) => {
  const token = sessionStorage.getItem('access_token')

  if (!token) {
    throw new Error('Please log in first')
  }

  const response = await fetch(`${API_URL}/api/workflows/${id}`, {
    headers: {
      Authorization: `Bearer ${token}`
    }
  })

  const result = await response.json()

  if (!response.ok) {
    throw new Error(result.message || 'Could not fetch workflow')
  }

  return result.workflow
}

// Update existing workflow
export const updateWorkflow = async (
  id,
  name,
  nodes,
  edges,
  isActive
) => {
  const token = sessionStorage.getItem('access_token')

  if (!token) {
    throw new Error('Please log in first')
  }

  const payload = buildWorkflowPayload(nodes, edges)

  const updateData = {
    name,
    nodes: payload.nodes,
    edges: payload.edges
  }

  if (isActive !== undefined) {
    updateData.isActive = isActive
  }

  const response = await fetch(`${API_URL}/api/workflows/${id}`, {
    method: 'PUT',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${token}`
    },
    body: JSON.stringify(updateData)
  })

  const result = await response.json()

  if (!response.ok) {
    throw new Error(result.message || 'Could not update workflow')
  }

  return result.workflow
}

// Validate workflow
export const validateWorkflow = async (id) => {
  const token = sessionStorage.getItem('access_token')

  if (!token) {
    throw new Error('Please log in first')
  }

  const response = await fetch(`${API_URL}/api/workflows/${id}/validate`, {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${token}`
    }
  })

  const result = await response.json()

  if (!response.ok) {
    throw new Error(result.message || 'Workflow validation failed')
  }

  return result
}

// Get webhook details
export const getWebhookDetails = async (id) => {
  const token = sessionStorage.getItem('access_token')

  if (!token) {
    throw new Error('Please log in first')
  }

  const response = await fetch(
    `${API_URL}/api/workflows/${id}/webhook`,
    {
      headers: {
        Authorization: `Bearer ${token}`
      }
    }
  )

  const result = await response.json()

  if (!response.ok) {
    throw new Error(
      result.message || 'Could not retrieve webhook details'
    )
  }

  return result
}