const express = require("express")
const { body } = require("express-validator")
const { getBills, getBillById, createBill, updateBillStatus, deleteBill, updateBill, getTaskForBill } = require("../controllers/billController")
const { auth, authorize } = require("../middleware/auth")
const router = express.Router()
router.get("/", auth, getBills)
router.get("/:id", auth, getBillById)
router.post(
  "/",
  auth,
  authorize("SuperAdmin", "Admin"),
  [
    body("customer.name").trim().isLength({ min: 2 }).withMessage("Customer name is required"),
    body("customer.phone").isMobilePhone().withMessage("Valid phone number is required"),
    body("customer.address").trim().isLength({ min: 5 }).withMessage("Customer address is required"),
    body("vehicle.brand").trim().isLength({ min: 2 }).withMessage("Vehicle brand is required"),
    // body("vehicle.model").trim().isLength({ min: 2 }).withMessage("Vehicle model is required"),
    body("vehicle.registrationNumber").trim().isLength({ min: 3 }).withMessage("Registration number is required"),
  ],
  createBill,
)
router.put("/:id", auth, authorize("SuperAdmin", "Admin"), updateBill)
router.patch("/:id/status", auth, authorize("SuperAdmin", "Admin", "Labour"), updateBillStatus)
router.delete("/:id", auth, authorize("SuperAdmin", "Admin"), deleteBill)
router.get('/task/:taskNumber', getTaskForBill);
module.exports = router
