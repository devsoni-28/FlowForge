const express = require('express')

const {
  createExecution,
  getExecution
} = require('../controllers/executionController')

const protect = require('../middleware/authMiddleware')

const router = express.Router()

router.use(protect)

router.post('/:workflowId/run', createExecution)
router.get('/:executionId', getExecution)

module.exports = router