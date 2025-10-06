const mongoose = require("mongoose")
const taskInventoryItemSchema = new mongoose.Schema({
  inventory: {
    type: mongoose.Schema.Types.ObjectId,
    ref: "Inventory",
    required: true,
  },
  quantity: {
    type: Number,
    required: true,
    min: 1,
  },
  unitPrice: {
    type: Number,
    required: true,
    min: 0,
  },
  totalPrice: {
    type: Number,
    required: true,
    min: 0,
  },
  priceType: {
    type: String,
    enum: ["customer", "shop"],
    required: true,
  },
  invoiceNumber: {
    type: String,
    required: true,
  },
})
const taskServiceSchema = new mongoose.Schema({
  service: {
    type: mongoose.Schema.Types.ObjectId,
    ref: "Service",
    required: true,
  },
  name: {
    type: String,
    required: true,
  },
  price: {
    type: Number,
    required: true,
    min: 0,
  },
  vehicleType: {
    type: String,
    enum: ["Moped", "Bike"],
    required: true,
  },
})
const taskSchema = new mongoose.Schema(
  {
    taskNumber: {
      type: String,
      unique: true,
      default: () => {
        const date = new Date()
        const dateStr =
          date.getFullYear().toString() +
          (date.getMonth() + 1).toString().padStart(2, "0") +
          date.getDate().toString().padStart(2, "0")
        const randomNum = Math.floor(Math.random() * 1000)
          .toString()
          .padStart(3, "0")
        return `TASK-${dateStr}-${randomNum}`
      },
    },
    title: {
      type: String,
      required: [true, "Task title is required"],
      trim: true,
      minlength: [3, "Title must be at least 3 characters"],
    },
    description: {
      type: String,
      required: [true, "Task description is required"],
      trim: true,
      minlength: [10, "Description must be at least 10 characters"],
    },
    customer: {
      name: {
        type: String,
        required: [true, "Customer name is required"],
        trim: true,
        minlength: [2, "Customer name must be at least 2 characters"],
      },
      phone: {
        type: String,
        required: [true, "Customer phone is required"],
        trim: true,
        minlength: [10, "Phone number must be at least 10 digits"],
      },
      email: {
        type: String,
        trim: true,
        lowercase: true,
      },
      address: {
        type: String,
        trim: true,
      },
    },
    vehicle: {
      type: {
        type: String,
        required: [true, "Vehicle type is required"],
        enum: {
          values: ["Moped", "Bike"], // Changed from Small, Medium, Large
          message: "Vehicle type must be Moped or Bike",
        },
      },
      brand: {
        type: String,
        trim: true,
      },
      model: {
        type: String,
        trim: true,
      },
      version: {
        type: String,
        trim: true,
      },
      purchaseDate: {
        type: Date,
      },
      plateNumber: {
        type: String,
        required: [true, "Vehicle plate number is required"],
        trim: true,
        uppercase: true,
        minlength: [3, "Plate number must be at least 3 characters"],
      },
    },
    assignedTo: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: [true, "Task must be assigned to a user"],
    },
    assignedBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: [true, "Task must have an assignedBy user"],
    },
    priority: {
      type: String,
      required: [true, "Task priority is required"],
      enum: {
        values: ["Low", "Medium", "High", "Urgent"],
        message: "Priority must be Low, Medium, High, or Urgent",
      },
      default: "Medium",
    },
    status: {
      type: String,
      required: [true, "Task status is required"],
      enum: {
        values: ["Pending", "In Progress", "Completed", "On Hold"],
        message: "Status must be Pending, In Progress, Completed, or On Hold",
      },
      default: "Pending",
    },
    dueDate: {
      type: Date,
      required: [true, "Due date is required"],
    },
    completedAt: {
      type: Date,
    },
    notes: {
      type: String,
      trim: true,
    },
    inventoryItems: [taskInventoryItemSchema],
        services: [taskServiceSchema],   
    labourCost: {
      type: Number,
      required: true,
      min: 0,
      default: 0,
    },   
    subtotal: {
      type: Number,
      required: true,
      min: 0,
      default: 0,
    },  
    totalAmount: {
      type: Number,
      required: true,
      min: 0,
      default: 0,
    },  
    bill: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Bill",
    },
  },
  {
    timestamps: true,
  },
)
taskSchema.index({ assignedTo: 1, status: 1 })
taskSchema.index({ createdAt: -1 })
taskSchema.index({ taskNumber: 1 })
taskSchema.index({ "vehicle.plateNumber": 1 })
taskSchema.pre("save", async function (next) {
  if (this.isNew && !this.taskNumber) {
    let isUnique = false
    let attempts = 0
    const maxAttempts = 10
    while (!isUnique && attempts < maxAttempts) {
      const date = new Date()
      const dateStr =
        date.getFullYear().toString() +
        (date.getMonth() + 1).toString().padStart(2, "0") +
        date.getDate().toString().padStart(2, "0")
      const randomNum = Math.floor(Math.random() * 1000)
        .toString()
        .padStart(3, "0")
      const taskNumber = `TASK-${dateStr}-${randomNum}`
      const existingTask = await this.constructor.findOne({ taskNumber })
      if (!existingTask) {
        this.taskNumber = taskNumber
        isUnique = true
      }
      attempts++
    }
    if (!isUnique) {
      const error = new Error("Unable to generate unique task number")
      return next(error)
    }
  }
  let inventoryTotal = 0
  let servicesTotal = 0
  if (this.inventoryItems && this.inventoryItems.length > 0) {
    inventoryTotal = this.inventoryItems.reduce((sum, item) => sum + item.totalPrice, 0)
  }
  if (this.services && this.services.length > 0) {
    servicesTotal = this.services.reduce((sum, service) => sum + service.price, 0)
  }
  this.subtotal = inventoryTotal + servicesTotal
  this.totalAmount = this.subtotal + (this.labourCost || 0)
  next()
})

module.exports = mongoose.model("Task", taskSchema)