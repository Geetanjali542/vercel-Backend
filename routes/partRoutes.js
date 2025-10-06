const express = require("express")
const { body } = require("express-validator")
const {
  getAllParts,
  createPart,
  updatePart,
  deletePart,
  getLowStockParts,
  adjustStock,
} = require("../controllers/partController")
const { auth, authorize } = require("../middleware/auth")

const router = express.Router()

// Get all parts
router.get("/", auth, getAllParts)

// Get low stock parts
router.get("/low-stock", auth, authorize("SuperAdmin", "Admin"), getLowStockParts)

// Create part
router.post(
  "/",
  auth,
  authorize("SuperAdmin", "Admin"),
  [
    body("name").trim().isLength({ min: 2 }).withMessage("Part name must be at least 2 characters"),
    body("sku").trim().isLength({ min: 2 }).withMessage("SKU is required"),
    body("category").isMongoId().withMessage("Valid category is required"),
    body("unitPrice").isNumeric().withMessage("Unit price must be a number"),
    body("currentStock").isInt({ min: 0 }).withMessage("Current stock must be a non-negative integer"),
    body("minStockLevel").optional().isInt({ min: 0 }).withMessage("Min stock level must be non-negative"),
    body("unit").isIn(["piece", "liter", "kg", "meter", "set"]).withMessage("Invalid unit"),
  ],
  createPart,
)

// Update part
router.put("/:id", auth, authorize("SuperAdmin", "Admin"), updatePart)

// Delete part
router.delete("/:id", auth, authorize("SuperAdmin", "Admin"), deletePart)

// Adjust stock
router.patch("/:id/adjust-stock", auth, authorize("SuperAdmin", "Admin"), adjustStock)

module.exports = router
