const express = require("express")
const { body, validationResult } = require("express-validator")
const Task = require("../models/Task")
const User = require("../models/User") // Using your existing User model
const Category = require("../models/Category")
const Inventory = require("../models/Inventory")
const LabourCost = require("../models/LabourCost")
const Service = require("../models/Service")
const { auth, authorize } = require("../middleware/auth")

const router = express.Router()

router.get("/", auth, async (req, res) => {
  try {
    const { startDate, endDate, customer, taskNumber, plateNumber, limit } = req.query; // Destructure 'limit'
    const query = {};

    // Labour can only see their assigned tasks
    if (req.user.role === "Labour") {
      query.assignedTo = req.user._id;
    }

    // Date filtering
    if (startDate || endDate) {
      query.createdAt = {};

      if (startDate) {
        // Set start of day for startDate
        const start = new Date(startDate);
        start.setHours(0, 0, 0, 0);
        query.createdAt.$gte = start;
      }

      if (endDate) {
        // Set end of day for endDate
        const end = new Date(endDate);
        end.setHours(23, 59, 59, 999);
        query.createdAt.$lte = end;
      }
    }

    // Customer name filtering
    if (customer) {
      query["customer.name"] = { $regex: customer, $options: "i" };
    }

    // Task number filtering
    if (taskNumber) {
      query.taskNumber = { $regex: taskNumber, $options: "i" };
    }

    // Plate number filtering
    if (plateNumber) {
      query["vehicle.plateNumber"] = { $regex: plateNumber, $options: "i" };
    }

    // Start building the Mongoose query chain
    let taskQuery = Task.find(query)
      .populate("assignedTo", "name email role")
      .populate("assignedBy", "name email role")
      .populate("bill", "billNumber customer.name")
      .populate("inventoryItems.inventory", "name sku quantity invoiceNumber sellingPriceToCustomer sellingPriceToShop")
      .populate("services.service", "name price vehicleType")
      .sort({ createdAt: -1 });

    // Apply limit if it exists and is a valid number
    if (limit) {
      const parsedLimit = parseInt(limit, 10);
      if (!isNaN(parsedLimit) && parsedLimit > 0) {
        taskQuery = taskQuery.limit(parsedLimit);
      }
    }

    // Execute the query
    const tasks = await taskQuery.exec(); // Declare 'tasks' once after building the query

    res.json(tasks);
  } catch (error) {
    console.error("Get tasks error:", error);
    res.status(500).json({ message: "Server error", error: error.message });
  }
});

router.get("/available-labour", async (req, res) => {
  try {
    // Get all active labour users
    const allLabour = await User.find({
      role: "Labour",
      isActive: true,
    }).select("name email phone")

 
    res.json(allLabour)
  } catch (error) {
    console.error("Get labour error:", error)
    res.status(500).json({ message: "Server error", error: error.message })
  }
})

// Create task
router.post(
  "/",
  auth,
  authorize("SuperAdmin", "Admin"),
  [
    body("title").trim().isLength({ min: 3 }).withMessage("Title must be at least 3 characters"),
    body("description").trim().isLength({ min: 10 }).withMessage("Description must be at least 10 characters"),
    body("customer.name").trim().isLength({ min: 2 }).withMessage("Customer name is required"),
    body("customer.phone")
      .trim()
      .isLength({ min: 10 })
      .withMessage("Phone number must be at least 10 digits")
      .matches(/^[0-9+\-\s()]+$/)
      .withMessage("Phone number contains invalid characters"),
    body("purchaseDate").isISO8601().withMessage("Valid purchase date is required"),
    // body("vehicle.registrationNumber").trim().isLength({ min: 3 }).withMessage("Registration number is required"),
    body("vehicle.plateNumber").trim().isLength({ min: 3 }).withMessage("Plate number is required"),
    body("assignedTo").isMongoId().withMessage("Valid assignedTo ID is required"),
    body("dueDate").isISO8601().withMessage("Valid due date is required"),
    body("priority").isIn(["Low", "Medium", "High", "Urgent"]).withMessage("Invalid priority"),
  ],
  async (req, res) => {
    try {
      console.log("=== TASK CREATION DEBUG ===")
      console.log("Request body:", JSON.stringify(req.body, null, 2))
      console.log("User from auth:", JSON.stringify(req.user, null, 2))

      const errors = validationResult(req)
      if (!errors.isEmpty()) {
        console.error("Validation errors:", errors.array())
        return res.status(400).json({
          message: "Validation failed",
          errors: errors.array(),
          details: errors
            .array()
            .map((err) => `${err.path}: ${err.msg}`)
            .join(", "),
        })
      }

      // Check if user exists and has required fields
      if (!req.user || !req.user._id) {
        console.error("User not found or missing _id:", req.user)
        return res.status(401).json({ message: "User authentication failed" })
      }

      console.log("Authenticated user ID:", req.user._id)
      console.log("Assigned to user ID:", req.body.assignedTo)

      // Validate assignedTo user exists and is active labour
      const assignedUser = await User.findById(req.body.assignedTo)
      if (!assignedUser) {
        console.error("Assigned user not found:", req.body.assignedTo)
        return res.status(400).json({ message: "Assigned user not found" })
      }

      if (assignedUser.role !== "Labour") {
        console.error("Assigned user is not Labour:", assignedUser.role)
        return res.status(400).json({ message: "Task can only be assigned to Labour users" })
      }

      if (!assignedUser.isActive) {
        console.error("Assigned user is not active:", assignedUser.isActive)
        return res.status(400).json({ message: "Cannot assign task to inactive user" })
      }

      console.log("Assigned user validated:", assignedUser.name, assignedUser.role)

      // Validate assignedBy user (current user)
      const assignedByUser = await User.findById(req.user._id)
      if (!assignedByUser) {
        console.error("AssignedBy user not found:", req.user._id)
        return res.status(401).json({ message: "Current user not found in database" })
      }

      console.log("AssignedBy user validated:", assignedByUser.name, assignedByUser.role)

      // Create task object
      const taskData = {
        ...req.body,
        assignedBy: req.user._id,
      }

      console.log("Creating task with data:", JSON.stringify(taskData, null, 2))

      const task = new Task(taskData)

      console.log("Task object created, attempting to save...")
      await task.save()
      // Handle inventory quantity decreases
      if (req.body.inventoryItems && req.body.inventoryItems.length > 0) {
        for (const item of req.body.inventoryItems) {
          const inventory = await Inventory.findById(item.inventory)
          if (inventory && inventory.quantity >= item.quantity) {
            inventory.quantity -= item.quantity
            await inventory.save()
          } else {
            return res.status(400).json({
              message: `Insufficient inventory for ${inventory?.name || 'item'}`
            })
          }
        }
      }
      console.log("Task saved successfully with ID:", task._id, "Task Number:", task.taskNumber)

      console.log("Populating task fields...")
      await task.populate([
        { path: "assignedTo", select: "name email role" },
        { path: "assignedBy", select: "name email role" },
        { path: "bill", select: "billNumber customer.name" },
      ])

      console.log("Task created and populated successfully")
      console.log("=== TASK CREATION SUCCESS ===")

      res.status(201).json({
        message: "Task created successfully",
        task,
        debug: {
          taskId: task._id,
          taskNumber: task.taskNumber,
          assignedTo: task.assignedTo.name,
          assignedBy: task.assignedBy.name,
        },
      })
    } catch (error) {
      console.error("=== TASK CREATION ERROR ===")
      console.error("Full error:", error)
      console.error("Error name:", error.name)
      console.error("Error message:", error.message)
      console.error("Error stack:", error.stack)

      // Handle specific MongoDB errors
      if (error.name === "ValidationError") {
        console.error("MongoDB Validation Error Details:")
        const validationErrors = Object.values(error.errors).map((err) => {
          console.error(`- ${err.path}: ${err.message}`)
          return err.message
        })
        return res.status(400).json({
          message: "Database validation failed",
          errors: validationErrors,
          details: validationErrors.join(", "),
        })
      }

      if (error.name === "MongoError" || error.name === "MongoServerError") {
        console.error("MongoDB error:", error.code, error.codeName)
        return res.status(500).json({ message: "Database error", error: error.message })
      }

      if (error.code === 11000) {
        console.error("Duplicate key error:", error.keyValue)
        return res.status(400).json({ message: "Duplicate task number generated, please try again" })
      }

      console.error("=== END TASK CREATION ERROR ===")
      res.status(500).json({
        message: "Server error",
        error: error.message,
        type: error.name,
        stack: process.env.NODE_ENV === "development" ? error.stack : undefined,
      })
    }
  },
)

// Update task status - only SuperAdmin and Admin can update
router.patch("/:id/status", auth, authorize("SuperAdmin", "Admin"), async (req, res) => {
  try {
    console.log("=== STATUS UPDATE DEBUG ===")
    console.log("Task ID:", req.params.id)
    console.log("Request body:", req.body)
    console.log("User:", req.user?.name, req.user?.role)

    const { status, notes } = req.body

    if (!status) {
      console.error("Status is missing from request body")
      return res.status(400).json({ message: "Status is required" })
    }

    console.log("Looking for task with ID:", req.params.id)
    const task = await Task.findById(req.params.id)

    if (!task) {
      console.error("Task not found with ID:", req.params.id)
      return res.status(404).json({ message: "Task not found" })
    }

    console.log("Task found:", task.taskNumber, "Current status:", task.status)
    console.log("Updating status from", task.status, "to", status)

    task.status = status
    if (notes) {
      console.log("Adding notes:", notes)
      task.notes = notes
    }
    if (status === "Completed") {
      console.log("Setting completedAt timestamp")
      task.completedAt = new Date()
    }

    console.log("Saving task...")
    await task.save()
    console.log("Task saved successfully")

    console.log("Re-fetching task with populated fields...")
    // Re-fetch the task with populated fields
    // const updatedTask = await Task.findById(task._id)
    //   .populate("assignedTo", "name email role")
    //   .populate("assignedBy", "name email role")
    //   .populate("bill", "billNumber customer.name")
    const updatedTask = await Task.findById(task._id)
      .populate("assignedTo", "name email role")
      .populate("assignedBy", "name email role")
      .populate("bill", "billNumber customer.name")
      .populate("inventoryItems.inventory", "name sku quantity invoiceNumber sellingPriceToCustomer sellingPriceToShop")
      .populate("services.service", "name price vehicleType")

    console.log("Task populated successfully")
    console.log("=== STATUS UPDATE SUCCESS ===")

    res.json({ message: "Task updated successfully", task: updatedTask })
  } catch (error) {
    console.error("=== STATUS UPDATE ERROR ===")
    console.error("Full error:", error)
    console.error("Error name:", error.name)
    console.error("Error message:", error.message)
    console.error("Error stack:", error.stack)

    // Handle specific MongoDB errors
    if (error.name === "ValidationError") {
      console.error("MongoDB Validation Error Details:")
      const validationErrors = Object.values(error.errors).map((err) => {
        console.error(`- ${err.path}: ${err.message}`)
        return err.message
      })
      return res.status(400).json({
        message: "Database validation failed",
        errors: validationErrors,
        details: validationErrors.join(", "),
      })
    }

    if (error.name === "CastError") {
      console.error("MongoDB Cast Error - Invalid ID format:", error.value)
      return res.status(400).json({ message: "Invalid task ID format" })
    }

    if (error.name === "MongoError" || error.name === "MongoServerError") {
      console.error("MongoDB error:", error.code, error.codeName)
      return res.status(500).json({ message: "Database error", error: error.message })
    }

    console.error("=== END STATUS UPDATE ERROR ===")
    res.status(500).json({
      message: "Server error",
      error: error.message,
      type: error.name,
      stack: process.env.NODE_ENV === "development" ? error.stack : undefined,
    })
  }
})

// Add progress notes - Labour can only add notes to their assigned tasks
router.patch("/:id/progress", auth, authorize("Labour"), async (req, res) => {
  try {
    const { notes } = req.body
    const task = await Task.findById(req.params.id)

    if (!task) {
      return res.status(404).json({ message: "Task not found" })
    }

    // Labour can only add notes to their own assigned tasks
    if (task.assignedTo.toString() !== req.user._id.toString()) {
      return res.status(403).json({ message: "Access denied. You can only update your own tasks." })
    }

    // Add progress notes without changing status
    task.notes = notes

    await task.save()

    // Re-fetch the task with populated fields
    // const updatedTask = await Task.findById(task._id)
    //   .populate("assignedTo", "name email role")
    //   .populate("assignedBy", "name email role")
    //   .populate("bill", "billNumber customer.name")
    const updatedTask = await Task.findById(task._id)
      .populate("assignedTo", "name email role")
      .populate("assignedBy", "name email role")
      .populate("bill", "billNumber customer.name")
      .populate("inventoryItems.inventory", "name sku quantity invoiceNumber sellingPriceToCustomer sellingPriceToShop")
      .populate("services.service", "name price vehicleType")

    res.json({ message: "Progress notes updated successfully", task: updatedTask })
  } catch (error) {
    console.error("Progress update error:", error)
    res.status(500).json({ message: "Server error", error: error.message })
  }
})

// Delete task - only SuperAdmin and Admin can delete
router.delete("/:id", auth, authorize("SuperAdmin", "Admin"), async (req, res) => {
  try {
    const task = await Task.findById(req.params.id)

    if (!task) {
      return res.status(404).json({ message: "Task not found" })
    }

    // Check if task has an associated bill
    if (task.bill) {
      return res.status(400).json({
        message: "Cannot delete task with associated bill. Please remove the bill association first.",
      })
    }

    await Task.findByIdAndDelete(req.params.id)

    res.json({ message: "Task deleted successfully" })
  } catch (error) {
    console.error("Delete task error:", error)
    res.status(500).json({ message: "Server error", error: error.message })
  }
})

// Update/Edit task - only SuperAdmin and Admin can edit
router.put(
  "/:id",
  auth,
  authorize("SuperAdmin", "Admin"),
  [
    body("title").trim().isLength({ min: 3 }).withMessage("Title must be at least 3 characters"),
    body("description").trim().isLength({ min: 10 }).withMessage("Description must be at least 10 characters"),
    body("customer.name").trim().isLength({ min: 2 }).withMessage("Customer name is required"),
    body("customer.phone")
      .trim()
      .isLength({ min: 10 })
      .withMessage("Phone number must be at least 10 digits")
      .matches(/^[0-9+\-\s()]+$/)
      .withMessage("Phone number contains invalid characters"),
    body("vehicle.type").isIn(["Moped", "Bike"]).withMessage("Invalid vehicle type"),
    body("vehicle.brand").optional().trim().isLength({ min: 2 }).withMessage("Vehicle brand must be at least 2 characters"),
    // body("vehicle.model").optional().trim().isLength({ min: 2 }).withMessage("Vehicle model must be at least 2 characters"),
body("vehicle.version")
  .optional({ checkFalsy: true }) // This means it will validate only if the value is not falsy (i.e., not empty string, null, undefined, 0, false)
  .trim()
  .isLength({ min: 2 })
  .withMessage("Vehicle version must be at least 2 characters"),    // body("purchaseDate").isISO8601().withMessage("Valid purchase date is required"),
    // body("vehicle.purchaseDate").isISO8601().withMessage("Valid purchase date is required"),
    // body("vehicle.registrationNumber").trim().isLength({ min: 3 }).withMessage("Registration number is required"),
    body("vehicle.plateNumber").trim().isLength({ min: 3 }).withMessage("Plate number is required"),
    body("assignedTo").isMongoId().withMessage("Valid assignedTo ID is required"),
    body("dueDate").isISO8601().withMessage("Valid due date is required"),
    body("priority").isIn(["Low", "Medium", "High", "Urgent"]).withMessage("Invalid priority"),
  ],
  async (req, res) => {
    try {
      const errors = validationResult(req)
      if (!errors.isEmpty()) {
        console.error("Edit validation errors:", errors.array())
        return res.status(400).json({
          message: "Validation failed",
          errors: errors.array(),
          details: errors
            .array()
            .map((err) => `${err.path}: ${err.msg}`)
            .join(", "),
        })
      }

      const task = await Task.findById(req.params.id)

      if (!task) {
        return res.status(404).json({ message: "Task not found" })
      }

      // Validate assignedTo user if it's being changed
      if (req.body.assignedTo && req.body.assignedTo !== task.assignedTo.toString()) {
        const assignedUser = await User.findById(req.body.assignedTo)
        if (!assignedUser) {
          return res.status(400).json({ message: "Assigned user not found" })
        }
        if (assignedUser.role !== "Labour") {
          return res.status(400).json({ message: "Task can only be assigned to Labour users" })
        }
        if (!assignedUser.isActive) {
          return res.status(400).json({ message: "Cannot assign task to inactive user" })
        }
      }

      console.log("Updating task with data:", req.body)

      // Update task fields
      Object.assign(task, req.body)

      await task.save()

      // Re-fetch the task with populated fields
      // const updatedTask = await Task.findById(task._id)
      //   .populate("assignedTo", "name email role")
      //   .populate("assignedBy", "name email role")
      //   .populate("bill", "billNumber customer.name")
      const updatedTask = await Task.findById(task._id)
        .populate("assignedTo", "name email role")
        .populate("assignedBy", "name email role")
        .populate("bill", "billNumber customer.name")
        .populate("inventoryItems.inventory", "name sku quantity invoiceNumber sellingPriceToCustomer sellingPriceToShop")
        .populate("services.service", "name price vehicleType")

      console.log("Task updated successfully:", task.taskNumber)
      res.json({ message: "Task updated successfully", task: updatedTask })
    } catch (error) {
      console.error("Edit task error:", error)
      res.status(500).json({ message: "Server error", error: error.message })
    }
  },
)
// --------------------------------------------------------------------------------
// Add new routes for fetching categories and inventory
router.get("/categories", auth, async (req, res) => {
  try {
    const categories = await Category.find({}).select("name _id")
    res.json(categories)
  } catch (error) {
    res.status(500).json({ message: "Server error", error: error.message })
  }
})
// This route fetches all available inventory categories, returning just their names and IDs.

router.get("/inventory/:categoryId", auth, async (req, res) => {
  try {
    const inventory = await Inventory.find({
      category: req.params.categoryId,
      // quantity: { $gt: 0 } - it shows the quantity with the filter 
    }).select("name sku quantity sellingPriceToCustomer sellingPriceToShop invoiceNumber")
    res.json(inventory)
  } catch (error) {
    res.status(500).json({ message: "Server error", error: error.message })
  }
})
// This function retrieves inventory items that belong to a specified category. It provides essential details such as the item's name, SKU, current quantity, and pricing.

router.get("/labour-cost/:vehicleType", auth, async (req, res) => {
  try {
    const labourCost = await LabourCost.findOne({ vehicleType: req.params.vehicleType })
    res.json(labourCost || { cost: 0 })
  } catch (error) {
    res.status(500).json({ message: "Server error", error: error.message })
  }
})
// This route retrieves the standard labour cost for a particular vehicleType. If no specific cost is defined, it defaults to zero.

router.get("/services/:vehicleType", auth, async (req, res) => {
  try {
    const services = await Service.find({
      vehicleType: req.params.vehicleType,
      isActive: true
    }).select("name price vehicleType")
    res.json(services)
  } catch (error) {
    res.status(500).json({ message: "Server error", error: error.message })
  }
})
// This function lists all active services available for a given vehicleType, showing their name, price, and vehicle type.

// Update task inventory and services
router.patch("/:id/inventory-services", auth, authorize("SuperAdmin", "Admin"), async (req, res) => {
  try {
    const { inventoryItems, services, labourCost } = req.body

    const task = await Task.findById(req.params.id)
    if (!task) {
      return res.status(404).json({ message: "Task not found" })
    }

    // Update inventory items
    if (inventoryItems) {
      // Process inventory updates (decrease quantities)
      for (const item of inventoryItems) {
        const inventory = await Inventory.findById(item.inventory)
        if (inventory && inventory.quantity >= item.quantity) {
          inventory.quantity -= item.quantity
          await inventory.save()
        } else {
          return res.status(400).json({
            message: `Insufficient inventory for ${inventory?.name || 'item'}`
          })
        }
      }
      task.inventoryItems = inventoryItems
    }

    // Update services
    if (services) {
      task.services = services
    }

    // Update labour cost
    if (labourCost !== undefined) {
      task.labourCost = labourCost
    }

    await task.save()

    const updatedTask = await Task.findById(task._id)
      .populate("assignedTo", "name email role")
      .populate("assignedBy", "name email role")
      .populate("inventoryItems.inventory", "name sku ")
      .populate("services.service", "name")

    res.json({ message: "Task updated successfully", task: updatedTask })
  } catch (error) {
    console.error("Update task inventory/services error:", error)
    res.status(500).json({ message: "Server error", error: error.message })
  }
})

// PATCH /:id/inventory-services (Update Task Inventory and Services) - This route allows "SuperAdmin" and "Admin" roles to update the inventory items, services, and labour cost associated with a task. Crucially, it reduces the quantity of inventory items from stock when they're added to a task and will return an error if there isn't enough stock

module.exports = router
