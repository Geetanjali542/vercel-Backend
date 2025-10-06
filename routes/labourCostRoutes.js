const express = require("express")
const { body } = require("express-validator")
const { getLabourCosts, updateLabourCost } = require("../controllers/labourCostController")
const { auth, authorize } = require("../middleware/auth")

const router = express.Router()

// Get all labour costs
router.get("/", auth, getLabourCosts)

// Update labour cost
router.put(
  "/",
  auth,
  authorize("SuperAdmin", "Admin"),
  [
    body("vehicleType").isIn(["Moped", "Bike"]).withMessage("Invalid vehicle type"),
    body("cost").isNumeric().withMessage("Cost must be a number"),
  ],
  updateLabourCost,
)

module.exports = router
