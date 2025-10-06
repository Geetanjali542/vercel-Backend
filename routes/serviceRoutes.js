const express = require("express")
const router = express.Router()
const serviceController = require("../controllers/serviceController")
const { auth, authorize } = require("../middleware/auth")

// Get all services (with filtering) - All authenticated users can view
router.get("/", auth, serviceController.getServices)

// Get services by vehicle type - All authenticated users can view
router.get("/vehicle-type/:vehicleType", auth, serviceController.getServicesByVehicleType)

// Get service statistics - Only SuperAdmin and Admin
router.get("/stats", auth, authorize("SuperAdmin", "Admin"), serviceController.getServiceStats)

// Create new service - Only SuperAdmin and Admin
router.post("/", auth, authorize("SuperAdmin", "Admin"), serviceController.createService)

// Update service - Only SuperAdmin and Admin
router.put("/:id", auth, authorize("SuperAdmin", "Admin"), serviceController.updateService)

// Delete service - Only SuperAdmin and Admin
router.delete("/:id", auth, authorize("SuperAdmin", "Admin"), serviceController.deleteService)

module.exports = router
