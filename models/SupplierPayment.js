const mongoose = require("mongoose")
const supplierPaymentSchema = new mongoose.Schema(
  {
    supplierId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Supplier",
      required: true,
    },
    userId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
    },
    invoiceNumber: {
      type: String,
      required: true,
      trim: true,
    },
    paymentDate: {
      type: Date,
      required: true,
    },
    amount: {
      type: Number,
      required: true,
      min: 0,
    },
    bankName: {
      type: String,
      required: false,
      trim: true,
    },
    accountNumber: {
      type: String,
      required: false,
      trim: true,
    },
    ifscCode: {
      type: String,
      required: false,
      trim: true,
    },
    paymentMethod: {
      type: [String],
      required: true,
      enum: ["UPI", "Cash"],
    },
    paymentStatus: {
      type: String,
      required: true,
      enum: ["Pending", "Paid"],
      default: "Pending",
    },
    description: {
      type: String,
      trim: true,
    },
    attachments: [
      {
        filename: String,
        originalName: String,
        mimetype: String,
        size: Number,
        uploadDate: {
          type: Date,
          default: Date.now,
        },
        url: String,
      },
    ],
    createdBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
    },
  },
  {
    timestamps: true,
  },
)
module.exports = mongoose.model("SupplierPayment", supplierPaymentSchema)
