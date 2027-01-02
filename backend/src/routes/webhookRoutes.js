const express = require('express')

const {
  triggerWebhook
} = require('../controllers/webhookController')

const router = express.Router()

router.post('/:token', triggerWebhook)

module.exports = router