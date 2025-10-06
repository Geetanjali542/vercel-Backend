const express = require("express")
const { body } = require("express-validator")
const {
  getSparePartsSales,
  getSparePartsSaleById,
  createSparePartsSale,
  updateSparePartsSale,
  deleteSparePartsSale,
} = require("../controllers/sparePartsSaleController")
const { auth, authorize } = require("../middleware/auth")

const router = express.Router()

// Get all spare parts sales
router.get("/", auth, getSparePartsSales)

// Get spare parts sale by ID
router.get("/:id", auth, getSparePartsSaleById)

// Create spare parts sale
router.post(
  "/",
  auth,
  authorize("SuperAdmin", "Admin"),
  [
    body("customer.name").trim().isLength({ min: 2 }).withMessage("Customer name is required"),
    body("customer.phone").isMobilePhone().withMessage("Valid phone number is required"),
    body("vehicle.type").isIn(["Moped", "Bike"]).withMessage("Vehicle type must be Moped or Bike"),
    body("vehicle.brand").trim().isLength({ min: 2 }).withMessage("Vehicle brand is required"),
    body("paymentMethod").isIn(["UPI", "CASH"]).withMessage("Payment method must be UPI or CASH"),
  ],
  createSparePartsSale,
)

// Update spare parts sale
router.put("/:id", auth, authorize("SuperAdmin", "Admin"), updateSparePartsSale)

// Delete spare parts sale
router.delete("/:id", auth, authorize("SuperAdmin", "Admin"), deleteSparePartsSale)

// In your routes file (e.g., billRoutes.js)


module.exports = router
