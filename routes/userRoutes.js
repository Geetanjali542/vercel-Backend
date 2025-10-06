const express = require("express")
const { body } = require("express-validator")
const User = require("../models/User")
const { auth, authorize } = require("../middleware/auth")

const router = express.Router()

// Get all users (SuperAdmin only)
router.get("/", auth, authorize("SuperAdmin", "Admin"), async (req, res) => {
  try {
    const users = await User.find().select("-password").populate("createdBy", "name")
    res.json(users)
  } catch (error) {
    res.status(500).json({ message: "Server error" })
  }
})
// Retrieves a list of all users, excluding their passwords. This route is restricted to "SuperAdmin" and "Admin" roles, and it populates the createdBy field to show who created each user.

// Get labour users (for task assignment)
router.get("/labour", auth, authorize("SuperAdmin", "Admin"), async (req, res) => {
  try {
    const labourUsers = await User.find({ role: "Labour", isActive: true }).select("name email")
    res.json(labourUsers)
  } catch (error) {
    res.status(500).json({ message: "Server error" })
  }
})
// This route (GET /labour) retrieves a list of all active users who have the "Labour" role, specifically returning their names and emails. It's accessible only to "SuperAdmin" and "Admin" roles.



// Update user
router.put(
  "/:id",
  auth,
  authorize("SuperAdmin", "Admin"), // This is correct
  [
    body("name").trim().isLength({ min: 2 }).withMessage("Name must be at least 2 characters"),
    body("email").isEmail().withMessage("Please provide a valid email"),
    body("role").isIn(["SuperAdmin", "Admin", "Labour"]).withMessage("Invalid role"),
    body("phone").isMobilePhone().withMessage("Please provide a valid phone number"),
    body("address").trim().isLength({ min: 5 }).withMessage("Address must be at least 5 characters"),
    body("password").optional().isLength({ min: 6 }).withMessage("Password must be at least 6 characters"),
  ],
  async (req, res) => {
    try {
      const { id } = req.params;
      const { name, email, role, phone, address, password } = req.body;

      // Check if user exists
      const user = await User.findById(id); // Correctly defined 'user'
      if (!user) {
        return res.status(404).json({ message: "User not found" });
      }

      // Check if email is already taken by another user
      const existingUser = await User.findOne({ email, _id: { $ne: id } });
      if (existingUser) {
        return res.status(400).json({ message: "Email already exists" });
      }

      // Prevent Admin from modifying SuperAdmin accounts or promoting users to SuperAdmin
      // CHANGE STARTS HERE: Replaced 'userToUpdate' with 'user'
      if (req.user.role === "Admin" && user && (user.role === "SuperAdmin" || req.body.role === "SuperAdmin")) {
        return res.status(403).json({ message: "Admins cannot modify SuperAdmin accounts or promote users to SuperAdmin." });
      }
      // CHANGE ENDS HERE

      // Prepare update data
      const updateData = {
        name,
        email,
        role,
        phone,
        address,
      };

      // Include password only if provided
      if (password) {
        updateData.password = password;
      }

      const updatedUser = await User.findByIdAndUpdate(id, updateData, {
        new: true,
        runValidators: true,
      }).select("-password");

      res.json({
        message: "User updated successfully",
        user: updatedUser,
      });
    } catch (error) {
      console.error("Error updating user:", error);
      res.status(500).json({ message: "Server error" });
    }
  },
);
// Updates an existing user's details (name, email, role, phone, address, and optionally password). This is restricted to "SuperAdmin" and "Admin". It includes validation for input fields and prevents "Admin" users from modifying "SuperAdmin" accounts or promoting users to "SuperAdmin".

router.delete("/:id", auth, authorize("SuperAdmin", "Admin"), async (req, res) => {
  try {
    const { id } = req.params;

    // Check if user exists
    const user = await User.findById(id);
    if (!user) {
      return res.status(404).json({ 
        success: false,
        message: "User not found" 
      });
    }

    // Prevent deleting the current user (self-deletion)
    if (user._id.toString() === req.user._id.toString()) {
      return res.status(400).json({ 
        success: false,
        message: "You cannot delete your own account" 
      });
    }

    // Only SuperAdmin can delete SuperAdmins
    if (user.role === "SuperAdmin" && req.user.role !== "SuperAdmin") {
      return res.status(403).json({ 
        success: false,
        message: "Only SuperAdmin can delete SuperAdmin accounts." 
      });
    }

    // Check if this is the last SuperAdmin (only applies when SuperAdmin is deleting SuperAdmin)
    if (user.role === "SuperAdmin" && req.user.role === "SuperAdmin") {
      const superAdminCount = await User.countDocuments({ 
        role: "SuperAdmin", 
        isActive: true 
      });
      
      if (superAdminCount <= 1) {
        return res.status(400).json({
          success: false,
          message: "Cannot delete the last active SuperAdmin. Create another SuperAdmin first.",
        });
      }
    }

    // Delete the user
    await User.findByIdAndDelete(id);

    res.json({ 
      success: true,
      message: "User deleted successfully" 
    });

  } catch (error) {
    console.error("Error deleting user:", error);
    res.status(500).json({ 
      success: false,
      message: "Server error",
      error: error.message 
    });
  }
});
// Deletes a user account. This action is restricted to "SuperAdmin" and "Admin". It prevents self-deletion, ensures only "SuperAdmin" can delete other "SuperAdmin" accounts, and prevents the deletion of the last active "SuperAdmin".

// Toggle user status
router.patch("/:id/toggle-status", auth, authorize("SuperAdmin", "Admin"), async (req, res) => {
  try {
    const { id } = req.params

    const user = await User.findById(id)
    if (!user) {
      return res.status(404).json({ message: "User not found" })
    }

    // Prevent deactivating the current user (self-deactivation)
    if (user._id.toString() === req.user._id.toString()) {
      return res.status(400).json({ message: "You cannot deactivate your own account" })
    }

    // Check if this is the last active SuperAdmin
    if (user.role === "SuperAdmin" && user.isActive) {
      const activeSuperAdminCount = await User.countDocuments({ role: "SuperAdmin", isActive: true })
      if (activeSuperAdminCount <= 1) {
        return res.status(400).json({
          message: "Cannot deactivate the last active SuperAdmin. Create another SuperAdmin first.",
        })
      }
    }
    if (req.user.role === "Admin" && user && user.role === "SuperAdmin" && user.isActive) {
      return res.status(403).json({ message: "Admins cannot deactivate SuperAdmins." });
    }

    user.isActive = !user.isActive
    await user.save()

    res.json({
      message: "User status updated successfully",
      user: { id: user._id, isActive: user.isActive },
    })
  } catch (error) {
    console.error("Error toggling user status:", error)
    res.status(500).json({ message: "Server error" })
  }
})
// Activates or deactivates a user account. This is restricted to "SuperAdmin" and "Admin". It prevents self-deactivation and the deactivation of the last active "SuperAdmin", and "Admin" users cannot deactivate "SuperAdmin" accounts.

module.exports = router
