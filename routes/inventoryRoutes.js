

const express = require("express")
const { body } = require("express-validator")
const {
  getAllInventory,
  createInventoryItem,
  updateInventoryItem,
  deleteInventoryItem,
  getLowStockItems,
  // adjustStock,
  getCategories,
  getSuppliers,
  reserveInventory,
  getItemHistory,
  getInventoryByInvoiceNumber, // Add this import
} = require("../controllers/inventoryController")
const { auth, authorize } = require("../middleware/auth")

const router = express.Router()

// Get all inventory items
router.get("/", auth, getAllInventory)

// Get low stock items
router.get("/low-stock", auth, authorize("SuperAdmin", "Admin"), getLowStockItems)

// Get categories
router.get("/categories", auth, getCategories)

// Get suppliers
router.get("/suppliers", auth, getSuppliers)

// Get inventory by invoice number
router.get("/invoice/:invoiceNumber", auth, getInventoryByInvoiceNumber)

// Create inventory item
router.post(
  "/",
  auth,
  authorize("SuperAdmin", "Admin"),
  [
    body("name").trim().isLength({ min: 2 }).withMessage("Name must be at least 2 characters"),
    body("category").isMongoId().withMessage("Valid category is required"),
    body("costPrice").isNumeric().withMessage("Cost price must be a number"),
    body("mrp").isNumeric().withMessage("MRP must be a number"),
    body("sellingPriceToCustomer").isNumeric().withMessage("Selling price to customer must be a number"),
    body("sellingPriceToShop").isNumeric().withMessage("Selling price to shop must be a number"),
    body("quantity").isInt({ min: 0 }).withMessage("Quantity must be a non-negative integer"),
    body("unit").isIn(["piece", "liter", "kg", "meter", "set"]).withMessage("Invalid unit"),
    // Optional invoice number validation
    body("invoiceNumber")
      .trim()
      .isLength({ min: 1, max: 50 })
      .withMessage("Invoice number must be between 1 and 50 characters"),
  ],
  createInventoryItem,
)

// Update inventory item
router.put("/:id", auth, authorize("SuperAdmin", "Admin"), updateInventoryItem)

// Delete inventory item
router.delete("/:id", auth, authorize("SuperAdmin", "Admin"), deleteInventoryItem)

// Adjust stock
// router.patch("/:id/adjust-stock", auth, authorize("SuperAdmin", "Admin"), adjustStock)

// Reserve/Unreserve inventory
router.patch("/:id/reserve", auth, authorize("SuperAdmin", "Admin"), reserveInventory)

// Get item history
router.get("/:id/history", auth, getItemHistory)

module.exports = router
