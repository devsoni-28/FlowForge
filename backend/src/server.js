require('dotenv').config()

const express = require('express')
const connectDB = require('../config/db')
const cors = require('cors')
const authRoutes = require('./routes/authRoutes')
const workflowRoutes = require('./routes/workflowRoutes')
const executionRoutes = require('./routes/executionRoutes')
const webhookRoutes = require('./routes/webhookRoutes')

const app = express()

const PORT = process.env.PORT || 5000

// Middleware
app.use(cors({
  origin: 'http://localhost:5173'
}))

app.use(express.json())

//auth
app.use('/api/auth', authRoutes)
app.use('/api/workflows', workflowRoutes)
app.use('/api/executions', executionRoutes)
app.use('/api/webhooks', webhookRoutes)

// Health Check API
app.get('/health', (req, res) => {
  res.status(200).json({
    success: true,
    message: 'FlowForge Backend is running successfully!',
    status: 'Healthy'
  })
})

// Start Server
const startServer = async () => {
  await connectDB()

  app.listen(PORT, () => {
    console.log(`FlowForge server running on http://localhost:${PORT}`)
  })
}

startServer()