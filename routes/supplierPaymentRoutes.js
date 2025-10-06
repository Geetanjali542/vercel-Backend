const express = require("express")
const { body, validationResult } = require("express-validator")
const {
  getSupplierPaymentHistory,
  createSupplierPayment,
  updateSupplierPayment,
  deleteSupplierPayment,
  getAllUsers,
} = require("../controllers/supplierPaymentController")
const { auth, authorize } = require("../middleware/auth")
const upload = require("../middleware/upload")


const router = express.Router()



const ensurePaymentMethodIsArray = (req, res, next) => {
  // Handle different ways the array might come in
  if (req.body.paymentMethod) {
    if (typeof req.body.paymentMethod === 'string') {
      // If it's a string, split it by comma
      req.body.paymentMethod = req.body.paymentMethod.split(',').map(method => method.trim());
    } else if (!Array.isArray(req.body.paymentMethod)) {
      // If it's not a string or array, convert to array
      req.body.paymentMethod = [req.body.paymentMethod];
    }
    // If it's already an array, leave it as is
  }
  next();
};
// Apply middleware to ensure paymentMethod is always an array



// --------------------------------------------------------------------
// Get supplier payment history
router.get("/supplier/:supplierId", auth, getSupplierPaymentHistory)

// Get all users for dropdown
router.get("/users", auth, getAllUsers)

// Create supplier payment
router.post(
  "/",
  auth,
  authorize("SuperAdmin", "Admin"),
  upload.single("attachments"),
  ensurePaymentMethodIsArray,
  [
    body("supplierId").notEmpty().withMessage("Supplier ID is required"),
    body("userId").notEmpty().withMessage("User ID is required"),
    body("invoiceNumber").trim().isLength({ min: 1 }).withMessage("Invoice number is required"),
    body("paymentDate").isISO8601().withMessage("Valid payment date is required"),
    body("amount").isFloat({ min: 0.01 }).withMessage("Amount must be greater than 0"),
    body("bankName").optional({ checkFalsy: true }).trim().isLength({ min: 2 }).withMessage("Bank name must be at least 2 characters if provided"),
    body("accountNumber").optional({ checkFalsy: true }).trim().isLength({ min: 1 }).withMessage("Account number must be at least 1 character if provided"),
    body("ifscCode").optional({ checkFalsy: true }).trim().isLength({ min: 11, max: 11 }).withMessage("IFSC code must be 11 characters if provided"),
    body("paymentMethod")
      .isArray({ min: 1 })
      .withMessage("At least one payment method is required")
      .custom((value) => {
        const allowedMethods = ["UPI", "Cash"]
        // if (!Array.isArray(value) || value.some(method => !allowedMethods.includes(method))) {
        //   throw new Error("Invalid payment method selected. Only UPI and Cash are allowed.")
        // }
        if (value.some(method => !allowedMethods.includes(method))) {
          throw new Error("Invalid payment method selected. Only UPI and Cash are allowed.")
        }
        return true
      }),
  ],
  createSupplierPayment,
)

// Update supplier payment
router.put("/:id", auth, authorize("SuperAdmin", "Admin"),
  upload.single("attachments"), // If attachments can be updated, keep Multer here
  ensurePaymentMethodIsArray,
  updateSupplierPayment)

// Delete supplier payment
router.delete("/:id", auth, authorize("SuperAdmin", "Admin"), deleteSupplierPayment)

module.exports = router
