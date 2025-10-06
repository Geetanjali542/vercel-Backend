const mongoose = require("mongoose")
const paymentSchema = new mongoose.Schema(
  {
    user: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
    },
    month: {
      type: Number,
      required: true,
      min: 1,
      max: 12,
    },
    year: {
      type: Number,
      required: true,
      min: 2020,
    },
    baseAmount: {
      type: Number,
      required: true,
      min: 0,
    },
    bonus: {
      type: Number,
      default: 0,
      min: 0,
    },
    deductions: {
      type: Number,
      default: 0,
      min: 0,
    },
    advancePaymentDone: {
      type: Number,
      default: 0,
      min: 0,
    },
    remainingPaymentLeft: {
      type: Number,
      default: 0,
      min: 0,
    },
    netAmount: {
      type: Number,
      default: 0,
    },
    tasksCompleted: {
      type: Number,
      default: 0,
      min: 0,
    },
    paymentMethod: {
      type: String,
      enum: ["Cash", "UPI"],
      default: "Cash", 
    },
    status: {
      type: String,
      enum: ["Pending", "Paid"],
      default: "Pending",
    },
    paymentDate: {
      type: Date,
    },
    notes: {
      type: String,
      maxlength: 500,
    },
    // Add this new field
    processedBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User", // This refers to your User model
      required: false, // Set to true if a payment *must* always have a processor
    },
  },
  {
    timestamps: true,
  },
)
paymentSchema.pre("save", function (next) {
  this.netAmount = this.baseAmount + this.bonus - this.deductions;
  this.remainingPaymentLeft = this.netAmount - (this.advancePaymentDone || 0);
  if (this.remainingPaymentLeft < 0) {
    this.remainingPaymentLeft = 0;
  }
  next();
});
paymentSchema.index({ user: 1, month: 1, year: 1 }, { unique: true })
paymentSchema.statics.getPaymentStats = function (userId) {
  return this.aggregate([
    { $match: { user: mongoose.Types.ObjectId(userId) } },
    {
      $group: {
        _id: null,
        totalPayments: { $sum: 1 },
        totalAmount: { $sum: "$netAmount" },
        avgAmount: { $avg: "$netAmount" },
        totalTasks: { $sum: "$tasksCompleted" },
        paidPayments: {
          $sum: { $cond: [{ $eq: ["$status", "Paid"] }, 1, 0] },
        },
        pendingPayments: {
          $sum: { $cond: [{ $eq: ["$status", "Pending"] }, 1, 0] },
        },
      },
    },
  ])
}
module.exports = mongoose.model("Payment", paymentSchema)
