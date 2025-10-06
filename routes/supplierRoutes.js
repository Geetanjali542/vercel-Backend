const express = require("express")
const { body } = require("express-validator")
const { getAllSuppliers, createSupplier, updateSupplier, deleteSupplier } = require("../controllers/supplierController")
const { auth, authorize } = require("../middleware/auth")

const router = express.Router()

// Get all suppliers
router.get("/", auth, getAllSuppliers)

// Create supplier
router.post(
  "/",
  auth,
  authorize("SuperAdmin", "Admin"),
  [
    body("supplierName").trim().isLength({ min: 2 }).withMessage("Supplier name must be at least 2 characters"),
    body("contactPerson").trim().isLength({ min: 2 }).withMessage("Contact person name is required"),
    // body("contactEmail").isEmail().withMessage("Please provide a valid email"),
    body("contactEmail").optional({ checkFalsy: true }).isEmail().withMessage("Please provide a valid email if provided"),
    body("contactPhone")
      .trim()
      .isLength({ min: 10, max: 15 })
      .withMessage("Phone number must be between 10-15 characters")
      .matches(/^[0-9+\-\s\(\)]+$/)
      .withMessage("Phone number can only contain digits, +, -, spaces, and parentheses"),
    // body("contactPhone").trim().isLength({ min: 10, max: 10 }).withMessage("Phone number must be exactly 10 digits"),
    //body("addressLine1").trim().isLength({ min: 5 }).withMessage("Address line 1 is required"),
    body("addressLine1").optional({ checkFalsy: true }).trim().isLength({ min: 5 }).withMessage("Address line 1 must be at least 5 characters if provided"),
    body("city").trim().isLength({ min: 2 }).withMessage("City is required"),
    body("state").trim().isLength({ min: 2 }).withMessage("State is required"),
    body("postalCode").trim().isLength({ min: 6, max: 6 }).withMessage("Postal code must be 6 digits"),
    body("country").trim().isLength({ min: 2 }).withMessage("Country is required"),
    // body("gstNumber")
    //   .trim()
    //   .isLength({ min: 15, max: 15 })
    //   .withMessage("GST number must be 15 characters")
    //   .matches(/^[0-9]{2}[A-Z]{5}[0-9]{4}[A-Z]{1}[1-9A-Z]{1}Z[0-9A-Z]{1}$/)
    //   .withMessage("GST number must be in valid format"),
    body("gstNumber").optional({ checkFalsy: true }).trim(), // Make it optional and remove specific length/regex validation
    body("paymentTerms").trim().isLength({ min: 2 }).withMessage("Payment terms are required"),
  ],
  createSupplier,
)

// Update supplier
router.put("/:id", auth, authorize("SuperAdmin", "Admin"), updateSupplier)

// Delete supplier
router.delete("/:id", auth, authorize("SuperAdmin", "Admin"), deleteSupplier)

module.exports = router
