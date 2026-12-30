import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { login } from '../../services/workflowApi'

const Login = () => {
  const navigate = useNavigate()
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [error, setError] = useState('')

  const handleSubmit = async (event) => {
    event.preventDefault()
    setError('')

    try {
      await login(email, password)
      navigate('/editor')
    } catch (error) {
      setError(error.message)
    }
  }

  return (
    <form onSubmit={handleSubmit}>
      <h1>FlowForge Login</h1>

      <p>
        <label>
          Email{' '}
          <input
            type="email"
            value={email}
            onChange={(event) => setEmail(event.target.value)}
            required
          />
        </label>
      </p>

      <p>
        <label>
          Password{' '}
          <input
            type="password"
            value={password}
            onChange={(event) => setPassword(event.target.value)}
            required
          />
        </label>
      </p>

      {error && <p role="alert">{error}</p>}
      <button type="submit">Log in</button>
    </form>
  )
}

export default Login
