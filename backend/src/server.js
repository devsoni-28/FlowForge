require('dotenv').config()

const express = require('express')
const connectDB = require('../config/db')
const cors = require('cors')

const app = express()

const PORT = process.env.PORT || 5000

// Middleware
app.use(cors({
  origin: 'http://localhost:5173'
}))

app.use(express.json())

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