const express = require("express")
const { body } = require("express-validator")
const {
  getAllCategories,
  createCategory,
  updateCategory,
  deleteCategory,
} = require("../controllers/categoryController")
const { auth, authorize } = require("../middleware/auth")

const router = express.Router()

// Get all categories
router.get("/", auth, getAllCategories)

// Create category
router.post(
  "/",
  auth,
  authorize("SuperAdmin", "Admin"),
  [
    body("name").trim().isLength({ min: 2 }).withMessage("Category name must be at least 2 characters"),
    body("description").optional().trim(),
  ],
  createCategory,
)

// Update category
router.put("/:id", auth, authorize("SuperAdmin", "Admin"), updateCategory)

// Delete category
router.delete("/:id", auth, authorize("SuperAdmin", "Admin"), deleteCategory)

module.exports = router
