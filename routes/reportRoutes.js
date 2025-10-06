const express = require("express")
const router = express.Router()
const { auth, authorize } = require("../middleware/auth")
const reportController = require("../controllers/reportController")

// Get analytics reports - Only SuperAdmin and Admin
router.get("/", auth, authorize("SuperAdmin", "Admin"), reportController.generateReport)

module.exports = router
