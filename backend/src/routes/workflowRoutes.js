const express = require('express')

const {
  createWorkflow,
  getWorkflows,
  getWorkflow,
  updateWorkflow,
  deleteWorkflow,
  validateWorkflow
} = require('../controllers/workflowController')

const protect = require('../middleware/authMiddleware')

const router = express.Router()

router.use(protect)

router.post('/', createWorkflow)
router.get('/', getWorkflows)
router.get('/:id', getWorkflow)
router.post('/:id/validate', validateWorkflow)
router.put('/:id', updateWorkflow)
router.delete('/:id', deleteWorkflow)

module.exports = router