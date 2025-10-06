const express = require("express")
const { body } = require("express-validator")
const { register, login, getProfile, registerSuperAdmin } = require("../controllers/authController")
const { auth, authorize } = require("../middleware/auth")

const router = express.Router()

// Register SuperAdmin (public route for first-time setup)
router.post(
  "/register-superadmin",
  [
    body("name").trim().isLength({ min: 2 }).withMessage("Name must be at least 2 characters"),
    body("email").isEmail().withMessage("Please provide a valid email"),
    body("password").isLength({ min: 6 }).withMessage("Password must be at least 6 characters"),
    body("role").equals("SuperAdmin").withMessage("Only SuperAdmin role allowed"),
    body("phone").isMobilePhone().withMessage("Please provide a valid phone number"),
    body("address").trim().isLength({ min: 5 }).withMessage("Address must be at least 5 characters"),
  ],
  registerSuperAdmin,
)

// Register (only SuperAdmin can create users)
router.post(
  "/register",
  auth,
  authorize("SuperAdmin"),
  [
    body("name").trim().isLength({ min: 2 }).withMessage("Name must be at least 2 characters"),
    body("email").isEmail().withMessage("Please provide a valid email"),
    body("password").isLength({ min: 6 }).withMessage("Password must be at least 6 characters"),
    body("role").isIn(["SuperAdmin", "Admin", "Labour"]).withMessage("Invalid role"),
    body("phone").isMobilePhone().withMessage("Please provide a valid phone number"),
    body("address").trim().isLength({ min: 5 }).withMessage("Address must be at least 5 characters"),
  ],
  register,
)


// Login
router.post(
  "/login",
  [
    body("email").isEmail().withMessage("Please provide a valid email"),
    body("password").exists().withMessage("Password is required"),
  ],
  login,
)

// Get profile
router.get("/profile", auth, getProfile)

module.exports = router
