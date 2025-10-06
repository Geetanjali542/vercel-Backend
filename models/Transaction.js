const mongoose = require("mongoose")

const transactionSchema = new mongoose.Schema(
  {
    part: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Part",
      required: [true, "Part is required for a transaction"],
    },
    transactionType: {
      type: String,
      enum: ["IN", "OUT", "ADJUSTMENT_IN", "ADJUSTMENT_OUT", "RETURN"],
      required: [true, "Transaction type is required"],
    },
    quantity: {
      type: Number,
      required: [true, "Quantity is required"],
      min: [1, "Quantity must be at least 1"],
    },
    transactionDate: {
      type: Date,
      default: Date.now,
    },
    reference: {
      type: String,
      trim: true,
    },
    reason: {
      type: String,
      trim: true,
    },
    user: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
    },
    unitPrice: {
      type: Number,
      min: [0, "Unit price cannot be negative"],
    },
    totalValue: {
      type: Number,
      min: [0, "Total value cannot be negative"],
    },
  },
  {
    timestamps: true,
  },
)

module.exports = mongoose.model("Transaction", transactionSchema)
            