import { useState } from 'react'
import './Login.css'

const API_URL = 'http://localhost:3001/api'

function Login({ onLogin }) {
  const [isRegister, setIsRegister] = useState(false)
  const [formData, setFormData] = useState({
    name: '',
    surname: '',
    username: '',
    password: ''
  })
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(false)

  const handleChange = (e) => {
    setFormData({
      ...formData,
      [e.target.name]: e.target.value
    })
    setError('')
  }

  const handleSubmit = async (e) => {
    e.preventDefault()
    setLoading(true)
    setError('')

    try {
      const endpoint = isRegister ? '/register' : '/login'
      const body = isRegister 
        ? formData 
        : { username: formData.username, password: formData.password }

      const response = await fetch(`${API_URL}${endpoint}`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(body)
      })

      const data = await response.json()

      if (!response.ok) {
        throw new Error(data.error || 'Something went wrong')
      }

      // Save user to localStorage
      localStorage.setItem('mathGameUser', JSON.stringify(data.user))
      onLogin(data.user)
    } catch (err) {
      setError(err.message)
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="login-container">
      <div className="login-card">
        <div className="login-header">
          <h1>🧮 Math Challenge</h1>
          <p>{isRegister ? 'Create your account' : 'Welcome back!'}</p>
        </div>

        <div className="tab-buttons">
          <button 
            className={`tab-btn ${!isRegister ? 'active' : ''}`}
            onClick={() => setIsRegister(false)}
          >
            Login
          </button>
          <button 
            className={`tab-btn ${isRegister ? 'active' : ''}`}
            onClick={() => setIsRegister(true)}
          >
            Register
          </button>
        </div>

        <form onSubmit={handleSubmit} className="login-form">
          {isRegister && (
            <>
              <div className="input-group">
                <label htmlFor="name">First Name</label>
                <input
                  type="text"
                  id="name"
                  name="name"
                  value={formData.name}
                  onChange={handleChange}
                  placeholder="Enter your first name"
                  required={isRegister}
                />
              </div>
              <div className="input-group">
                <label htmlFor="surname">Last Name</label>
                <input
                  type="text"
                  id="surname"
                  name="surname"
                  value={formData.surname}
                  onChange={handleChange}
                  placeholder="Enter your last name"
                  required={isRegister}
                />
              </div>
            </>
          )}

          <div className="input-group">
            <label htmlFor="username">Username</label>
            <input
              type="text"
              id="username"
              name="username"
              value={formData.username}
              onChange={handleChange}
              placeholder="Enter your username"
              required
            />
          </div>

          <div className="input-group">
            <label htmlFor="password">Password</label>
            <input
              type="password"
              id="password"
              name="password"
              value={formData.password}
              onChange={handleChange}
              placeholder="Enter your password"
              required
            />
          </div>

          {error && <p className="error-message">❌ {error}</p>}

          <button type="submit" className="submit-btn" disabled={loading}>
            {loading ? '⏳ Please wait...' : (isRegister ? '🚀 Create Account' : '🎮 Login & Play')}
          </button>
        </form>

        <div className="login-footer">
          <p>
            {isRegister 
              ? 'Already have an account? ' 
              : "Don't have an account? "}
            <button 
              className="switch-btn"
              onClick={() => setIsRegister(!isRegister)}
            >
              {isRegister ? 'Login here' : 'Register now'}
            </button>
          </p>
        </div>
      </div>
    </div>
  )
}

export default Login
