// const mongoose = require("mongoose")

// const purchaseOrderSchema = new mongoose.Schema(
//   {
//     poNumber: {
//       type: String,
//       required: [true, "Purchase Order number is required"],
//       unique: true,
//       trim: true,
//     },
//     supplier: {
//       type: mongoose.Schema.Types.ObjectId,
//       ref: "Supplier",
//       required: [true, "Supplier is required"],
//     },
//     orderDate: {
//       type: Date,
//       default: Date.now,
//     },
//     expectedDeliveryDate: {
//       type: Date,
//     },
//     status: {
//       type: String,
//       enum: ["PENDING", "ORDERED", "RECEIVED_PARTIAL", "RECEIVED_FULL", "CANCELLED"],
//       default: "PENDING",
//     },
//     items: [
//       {
//         part: {
//           type: mongoose.Schema.Types.ObjectId,
//           ref: "Part",
//           required: [true, "Part is required for a PO item"],
//         },
//         orderedQuantity: {
//           type: Number,
//           required: [true, "Ordered quantity is required"],
//           min: [1, "Quantity must be at least 1"],
//         },
//         receivedQuantity: {
//           type: Number,
//           default: 0,
//           min: [0, "Received quantity cannot be negative"],
//         },
//         unitPriceAtOrder: {
//           type: Number,
//           required: [true, "Unit price at order is required"],
//           min: [0, "Unit price cannot be negative"],
//         },
//       },
//     ],
//     totalAmount: {
//       type: Number,
//       min: [0, "Total amount cannot be negative"],
//     },
//     notes: {
//       type: String,
//       trim: true,
//     },
//     createdBy: {
//       type: mongoose.Schema.Types.ObjectId,
//       ref: "User",
//     },
//   },
//   {
//     timestamps: true,
//   },
// )

// // Calculate total amount before saving
// purchaseOrderSchema.pre("save", function (next) {
//   this.totalAmount = this.items.reduce((total, item) => {
//     return total + item.orderedQuantity * item.unitPriceAtOrder
//   }, 0)
//   next()
// })

// module.exports = mongoose.model("PurchaseOrder", purchaseOrderSchema)
