// const express = require("express")
// const router = express.Router()
// const { body, validationResult } = require("express-validator")
// const { auth, authorize } = require("../middleware/auth")

// const {
//   getUserTaskHistory,
//   getUserPaymentHistory,
//   createPayment,
//   updatePayment,
//   deletePayment,
//   getUserStats,
// } = require("../controllers/userHistoryController")

// // Validation middleware
// const handleValidationErrors = (req, res, next) => {
//   const errors = validationResult(req)
//   if (!errors.isEmpty()) {
//     return res.status(400).json({
//       success: false,
//       message: "Validation errors",
//       errors: errors.array(),
//     })
//   }
//   next()
// }

// // Payment validation rules
// const paymentValidation = [
//   body("month").isInt({ min: 1, max: 12 }).withMessage("Month must be between 1 and 12"),
//   body("year").isInt({ min: 2020, max: 2030 }).withMessage("Year must be between 2020 and 2030"),
//   // body("basicSalary").isFloat({ min: 0 }).withMessage("Basic salary must be a positive number"),
//     body("baseAmount").isFloat({ min: 0 }).withMessage("Base amount must be a positive number"), // Modified field name
//   body("overtime").optional().isFloat({ min: 0 }).withMessage("Overtime must be a positive number"),
//   body("bonus").optional().isFloat({ min: 0 }).withMessage("Bonus must be a positive number"),
//   body("deductions").optional().isFloat({ min: 0 }).withMessage("Deductions must be a positive number"),
//   body("paymentMethod")
//     .optional()
//     .isIn(["Cash", "Bank Transfer", "Cheque", "UPI"])
//     .withMessage("Invalid payment method"),
//   body("status").optional().isIn(["Pending", "Paid", "Cancelled"]).withMessage("Invalid payment status"),
// ]

// // Routes with access control

// // Get user task history
// // Access: SuperAdmin (all users), Admin (all users), Labour (own history only)
// // router.get("/tasks/:userId", auth, getUserTaskHistory)
// router.get("/:userId/tasks", auth, getUserTaskHistory)

// // Get user payment history
// // Access: SuperAdmin (all users), Admin (all users), Labour (denied)

// // router.get("/payments/:userId", auth, authorize("SuperAdmin", "Admin"), getUserPaymentHistory)
// router.get("/:userId/payments", auth, authorize("SuperAdmin", "Admin"), getUserPaymentHistory);

// // Get user statistics
// // Access: SuperAdmin (all users), Admin (all users), Labour (own stats only)
// router.get("/:userId/stats", auth, authorize("SuperAdmin", "Admin", "Labour"), getUserStats)

// // Create payment record
// // Access: SuperAdmin, Admin only
// router.post(
//   "/:userId/payments",
//   auth,
//   authorize("SuperAdmin", "Admin"),
//   paymentValidation,
//   handleValidationErrors,
//   createPayment,
// )

// // Update payment record
// // Access: SuperAdmin, Admin only
// router.put("/payments/:paymentId", auth, authorize("SuperAdmin", "Admin"), updatePayment)

// // Delete payment record
// // Access: SuperAdmin only
// router.delete("/payments/:paymentId", auth, authorize("SuperAdmin"), deletePayment)

// module.exports = router
// -----------------------------------------------------------------------------------------------------------------------------------
// const express = require("express");
// const router = express.Router();
// const { auth, authorize } = require("../middleware/auth");
// const userHistoryController = require("../controllers/userHistoryController");

// @desc      Get all user histories
// @route     GET /api/v1/user-histories
// @access    Private (SuperAdmin, Admin)

// router.get("/", auth, authorize("SuperAdmin", "Admin"), userHistoryController.getAllUserHistories);

// @desc      Get single user history
// @route     GET /api/v1/user-histories/:id
// @access    Private (SuperAdmin, Admin)
// router.get("/:id", auth, authorize("SuperAdmin", "Admin"), userHistoryController.getUserHistory);

// @desc      Create user history
// @route     POST /api/v1/user-histories
// @access    Private (SuperAdmin, Admin)
// router.post("/", auth, authorize("SuperAdmin", "Admin"), userHistoryController.createUserHistory);

// @desc      Update user history
// @route     PUT /api/v1/user-histories/:id
// @access    Private (SuperAdmin, Admin)
// router.put("/:id", auth, authorize("SuperAdmin", "Admin"), userHistoryController.updateUserHistory);

// @desc      Delete user history
// @route     DELETE /api/v1/user-histories/:id
// @access    Private (SuperAdmin, Admin)
// router.delete("/:id", auth, authorize("SuperAdmin", "Admin"), userHistoryController.deleteUserHistory);

// Advance salary routes
// router.post("/:userId/advance-salary", auth, authorize("SuperAdmin", "Admin"), userHistoryController.getAdvanceHistory)
// router.get("/:userId/advance-history", auth, authorize("SuperAdmin", "Admin"), userHistoryController.getAdvanceHistory)

// module.exports = router;
// ---------------------------------------------------------------------
const express = require("express");
const router = express.Router();
const { auth, authorize } = require("../middleware/auth");
const userHistoryController = require("../controllers/userHistoryController");

// Task history routes
router.get("/:userId/tasks", auth, userHistoryController.getUserTaskHistory);

// Payment history routes
router.get("/:userId/payments", auth, userHistoryController.getUserPaymentHistory);
router.post("/:userId/payments", auth, authorize("SuperAdmin", "Admin"), userHistoryController.createPayment);
router.put("/payments/:paymentId", auth, authorize("SuperAdmin", "Admin"), userHistoryController.updatePayment);
router.delete("/payments/:paymentId", auth, authorize("SuperAdmin", "Admin"), userHistoryController.deletePayment);

// User statistics
router.get("/:userId/stats", auth, userHistoryController.getUserStats);

// Advance salary routes
// router.post("/:userId/advance-salary", auth, authorize("SuperAdmin", "Admin"), userHistoryController.giveAdvanceSalary);
// router.get("/:userId/advance-history", auth, authorize("SuperAdmin", "Admin"), userHistoryController.getAdvanceHistory);

module.exports = router;
