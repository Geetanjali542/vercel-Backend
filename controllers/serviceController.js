const Service = require("../models/Service")

// Get all services with filtering
exports.getServices = async (req, res) => {
  try {
    console.log("=== GET SERVICES DEBUG ===")
    console.log("User:", req.user?.name, "Role:", req.user?.role)
    console.log("Query params:", req.query)

    const { search, vehicleType, category, page = 1, limit = 50 } = req.query

    const query = { isActive: true }

    // Add search filter
    if (search) {
      query.$or = [
        { name: { $regex: search, $options: "i" } },
        { description: { $regex: search, $options: "i" } },
        { category: { $regex: search, $options: "i" } },
      ]
    }

    // Add vehicle type filter
    if (vehicleType) {
      query.vehicleType = vehicleType
    }

    // Add category filter
    if (category) {
      query.category = { $regex: category, $options: "i" }
    }

    console.log("MongoDB query:", query)

    const services = await Service.find(query)
      .populate("createdBy", "name")
      .populate("updatedBy", "name")
      .sort({ createdAt: -1 })
      .limit(limit * 1)
      .skip((page - 1) * limit)

    console.log("Found services:", services.length)

    res.json(services) // Return array directly to match frontend expectation
  } catch (error) {
    console.error("Error fetching services:", error)
    res.status(500).json({ message: "Error fetching services", error: error.message })
  }
}
// exports.getServices: This function retrieves a list of all active services. It supports filtering and
//  searching by search term (name, description, category), vehicleType (e.g., "Moped", "Bike"), and category. 
// It also includes pagination (page, limit) and populates details of who created and last updated each service.

// Get services by vehicle type (for bill creation)
exports.getServicesByVehicleType = async (req, res) => {
  try {
    const { vehicleType } = req.params

    const services = await Service.find({
      vehicleType,
      isActive: true,
    }).sort({ name: 1 })

    res.json(services)
  } catch (error) {
    console.error("Error fetching services by vehicle type:", error)
    res.status(500).json({ message: "Error fetching services", error: error.message })
  }
}
// exports.getServicesByVehicleType: This function specifically fetches active services tailored for a given vehicleType. It's likely used when creating a bill or task to present only relevant services for a particular vehicle.

// Create new service
exports.createService = async (req, res) => {
  try {
    console.log("=== CREATE SERVICE DEBUG ===")
    console.log("User:", req.user?.name, "Role:", req.user?.role)
    console.log("Request body:", req.body)

    const { name, description, vehicleType, price, estimatedTime, category } = req.body

    // Validation
    if (!name || name.trim().length < 3) {
      return res.status(400).json({ message: "Service name must be at least 3 characters" })
    }

    if (!vehicleType || !["Moped", "Bike"].includes(vehicleType)) {
      return res.status(400).json({ message: "Valid vehicle type is required" })
    }

    if (!price || price <= 0) {
      return res.status(400).json({ message: "Price must be greater than 0" })
    }

    // Check for duplicate service name for same vehicle type
    const existingService = await Service.findOne({
      name: name.trim(),
      vehicleType,
      isActive: true,
    })

    if (existingService) {
      return res.status(400).json({
        message: `Service "${name}" already exists for ${vehicleType} vehicles`,
      })
    }

    const service = new Service({
      name: name.trim(),
      description: description?.trim(),
      vehicleType,
      price: Number.parseFloat(price),
      estimatedTime: estimatedTime ? Number.parseInt(estimatedTime) : 0,
      category: category?.trim(),
      createdBy: req.user._id,
    })

    await service.save()
    await service.populate("createdBy", "name")

    console.log("Service created successfully:", service._id)

    res.status(201).json({
      message: "Service created successfully",
      service,
    })
  } catch (error) {
    console.error("Error creating service:", error)
    if (error.code === 11000) {
      return res.status(400).json({ message: "Service with this name already exists for this vehicle type" })
    }
    res.status(500).json({ message: "Error creating service", error: error.message })
  }
}
// exports.createService: This function allows the creation of a new service entry. It performs validations on
// the input data (e.g., name length, valid vehicleType, price > 0) and checks for duplicate service names for
// the same vehicle type to prevent redundant entries. It then saves the new service to the database.

// Update service
exports.updateService = async (req, res) => {
  try {
    console.log("=== UPDATE SERVICE DEBUG ===")
    console.log("User:", req.user?.name, "Role:", req.user?.role)
    console.log("Service ID:", req.params.id)
    console.log("Request body:", req.body)

    const { id } = req.params
    const { name, description, vehicleType, price, estimatedTime, category } = req.body

    const service = await Service.findById(id)
    if (!service) {
      return res.status(404).json({ message: "Service not found" })
    }

    // Validation
    if (!name || name.trim().length < 3) {
      return res.status(400).json({ message: "Service name must be at least 3 characters" })
    }

    if (!vehicleType || !["Moped", "Bike"].includes(vehicleType)) {
      return res.status(400).json({ message: "Valid vehicle type is required" })
    }

    if (!price || price <= 0) {
      return res.status(400).json({ message: "Price must be greater than 0" })
    }

    // Check for duplicate service name for same vehicle type (excluding current service)
    const existingService = await Service.findOne({
      _id: { $ne: id },
      name: name.trim(),
      vehicleType,
      isActive: true,
    })

    if (existingService) {
      return res.status(400).json({
        message: `Service "${name}" already exists for ${vehicleType} vehicles`,
      })
    }

    // Update service
    service.name = name.trim()
    service.description = description?.trim()
    service.vehicleType = vehicleType
    service.price = Number.parseFloat(price)
    service.estimatedTime = estimatedTime ? Number.parseInt(estimatedTime) : 0
    service.category = category?.trim()
    service.updatedBy = req.user._id

    await service.save()
    await service.populate(["createdBy", "updatedBy"], "name")

    console.log("Service updated successfully:", service._id)

    res.json({
      message: "Service updated successfully",
      service,
    })
  } catch (error) {
    console.error("Error updating service:", error)
    if (error.code === 11000) {
      return res.status(400).json({ message: "Service with this name already exists for this vehicle type" })
    }
    res.status(500).json({ message: "Error updating service", error: error.message })
  }
}
// exports.updateService: This function updates an existing service's details. It first verifies if the service exists, then applies validations similar to createService, including a check for duplicate names (excluding the current service being updated). It updates the service and records the user who made the change.

// -----------------------------------------------------------------------------------------------
// Delete service (soft delete)
// exports.deleteService = async (req, res) => {
//   try {
//     console.log("=== DELETE SERVICE DEBUG ===")
//     console.log("User:", req.user?.name, "Role:", req.user?.role)
//     console.log("Service ID:", req.params.id)

//     const { id } = req.params

//     const service = await Service.findById(id)
//     if (!service) {
//       return res.status(404).json({ message: "Service not found" })
//     }

//     // Check if service is used in any bills (if Bill model exists)
//     try {
//       const Bill = require("../models/Bill")
//       const billsUsingService = await Bill.countDocuments({
//         "services.service": id,
//       })

//       if (billsUsingService > 0) {
//         return res.status(400).json({
//           message: `Cannot delete service. It is used in ${billsUsingService} bill(s)`,
//         })
//       }
//     } catch (billError) {
//       // Bill model might not exist yet, continue with deletion
//       console.log("Bill model not found, proceeding with service deletion")
//     }

//     // Soft delete
//     service.isActive = false
//     service.updatedBy = req.user._id
//     await service.save()

//     console.log("Service deleted successfully:", service._id)

//     res.json({ message: "Service deleted successfully" })
//   } catch (error) {
//     console.error("Error deleting service:", error)
//     res.status(500).json({ message: "Error deleting service", error: error.message })
//   }
// }
// exports.deleteService: This function performs a "soft delete" of a service. Instead of permanently 
// removing it from the database, it sets an isActive flag to false. Before doing so, it attempts to check if 
// the service is currently used in any existing Bill records; if it is, the deletion is prevented to maintain
// data integrity. 
// It means the service is only deleted from the frontend. 

// ... (rest of your controller file)

// Delete service (hard delete with integrity check)
exports.deleteService = async (req, res) => {
  try {
    console.log("=== DELETE SERVICE DEBUG ===")
    console.log("User:", req.user?.name, "Role:", req.user?.role)
    console.log("Service ID:", req.params.id)

    const { id } = req.params

    const service = await Service.findById(id)
    if (!service) {
      return res.status(404).json({ message: "Service not found" })
    }

    // Check if service is used in any bills (MAINTAINING DATA INTEGRITY)
    try {
      // Dynamic require ensures Bill model is loaded only when needed here
      constBill = require("../models/Bill") 
      const billsUsingService = await Bill.countDocuments({
        "services.service": id,
      })

      if (billsUsingService > 0) {
        return res.status(400).json({
          message: `Cannot delete service. It is used in ${billsUsingService} bill(s).`,
        })
      }
    } catch (billError) {
      // This block catches errors if '../models/Bill' cannot be found or if there's
      // an issue with the database query for bills.
      // If you want to strictly prevent deletion unless the bill check succeeds,
      // you could return a 500 error here.
      console.warn("Could not check Bill model for service usage:", billError.message);
      // For this scenario, since the Bill model might genuinely not exist in some setups,
      // it logs a warning and proceeds with deletion if no error is explicitly returned.
      // If you want to *always* prevent deletion if the Bill check fails for any reason,
      // uncomment the line below:
      // return res.status(500).json({ message: "Failed to verify service usage due to system error.", error: billError.message });
    }

    // Perform HARD DELETE
    await Service.findByIdAndDelete(req.params.id)

    console.log("Service completely deleted successfully:", id)

    res.json({ message: "Service deleted successfully" })
  } catch (error) {
    console.error("Error deleting service:", error)
    res.status(500).json({ message: "Error deleting service", error: error.message })
  }
}


// -------------------------------------------------------------------------------------------------------
// Get service statistics
exports.getServiceStats = async (req, res) => {
  try {
    const stats = await Service.aggregate([
      { $match: { isActive: true } },
      {
        $group: {
          _id: "$vehicleType",
          count: { $sum: 1 },
          avgPrice: { $avg: "$price" },
          minPrice: { $min: "$price" },
          maxPrice: { $max: "$price" },
        },
      },
    ])

    const totalServices = await Service.countDocuments({ isActive: true })

    res.json({
      totalServices,
      byVehicleType: stats,
    })
  } catch (error) {
    console.error("Error fetching service stats:", error)
    res.status(500).json({ message: "Error fetching service statistics", error: error.message })
  }
}
// exports.getServiceStats: This function generates statistical insights about the services. It uses MongoDB 
// aggregation to group services by vehicleType and calculates the count, average price, minimum price, and
//  maximum price for services within each type. It also provides the total count of active services.
// This fun is not being used currently. 




