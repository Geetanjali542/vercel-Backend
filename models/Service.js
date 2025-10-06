const mongoose = require("mongoose")
const serviceSchema = new mongoose.Schema(
  {
    name: {
      type: String,
      required: [true, "Service name is required"],
      trim: true,
      minlength: [3, "Service name must be at least 3 characters"],
      maxlength: [100, "Service name cannot exceed 100 characters"],
    },
    description: {
      type: String,
      trim: true,
      maxlength: [500, "Description cannot exceed 500 characters"],
    },
    vehicleType: {
      type: String,
      required: [true, "Vehicle type is required"],
      enum: {
        values: ["Moped", "Bike"],
        message: "Vehicle type must be Moped or Bike",
      },
    },
    price: {
      type: Number,
      required: [true, "Price is required"],
      min: [0, "Price must be greater than 0"],
    },
    estimatedTime: {
      type: Number,
      min: [0, "Estimated time cannot be negative"],
      default: 0,
    },
    category: {
      type: String,
      trim: true,
      maxlength: [50, "Category cannot exceed 50 characters"],
    },
    isActive: {
      type: Boolean,
      default: true,
    },
    createdBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
    },
    updatedBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
    },
  },
  {
    timestamps: true,
  },
)
serviceSchema.index({ name: 1, vehicleType: 1, isActive: 1 }, { unique: true })
serviceSchema.index({ vehicleType: 1, isActive: 1 })
serviceSchema.index({ category: 1, isActive: 1 })
serviceSchema.index({ createdAt: -1 })
module.exports = mongoose.model("Service", serviceSchema)
