const express = require("express")
const { body } = require("express-validator")
const {
  getAllPurchaseOrders,
  createPurchaseOrder,
  updatePurchaseOrderStatus,
  receivePurchaseOrder,
} = require("../controllers/purchaseOrderController")
const { auth, authorize } = require("../middleware/auth")

const router = express.Router()

// Get all purchase orders
router.get("/", auth, authorize("SuperAdmin", "Admin"), getAllPurchaseOrders)

// Create purchase order
router.post(
  "/",
  auth,
  authorize("SuperAdmin", "Admin"),
  [
    body("supplier").isMongoId().withMessage("Valid supplier is required"),
    body("items").isArray({ min: 1 }).withMessage("At least one item is required"),
    body("items.*.part").isMongoId().withMessage("Valid part is required for each item"),
    body("items.*.orderedQuantity").isInt({ min: 1 }).withMessage("Ordered quantity must be at least 1"),
    body("items.*.unitPriceAtOrder").isNumeric().withMessage("Unit price is required"),
  ],
  createPurchaseOrder,
)

// Update purchase order status
router.patch("/:id/status", auth, authorize("SuperAdmin", "Admin"), updatePurchaseOrderStatus)

// Receive purchase order
router.patch("/:id/receive", auth, authorize("SuperAdmin", "Admin"), receivePurchaseOrder)

module.exports = router
