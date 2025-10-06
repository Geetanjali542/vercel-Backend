// const mongoose = require("mongoose")

// const partSchema = new mongoose.Schema(
//   {
//     name: {
//       type: String,
//       required: [true, "Part name is required"],
//       trim: true,
//       unique: true,
//     },
//     sku: {
//       type: String,
//       required: [true, "SKU is required"],
//       unique: true,
//       trim: true,
//     },
//     description: {
//       type: String,
//       trim: true,
//     },
//     category: {
//       type: mongoose.Schema.Types.ObjectId,
//       ref: "Category",
//       required: [true, "Category is required"],
//     },
//     brand: {
//       type: String,
//       trim: true,
//     },
//     unitPrice: {
//       type: Number,
//       required: [true, "Unit price is required"],
//       min: [0, "Unit price cannot be negative"],
//     },
//     currentStock: {
//       type: Number,
//       required: [true, "Current stock is required"],
//       min: [0, "Stock cannot be negative"],
//       default: 0,
//     },
//     minStockLevel: {
//       type: Number,
//       min: [0, "Minimum stock level cannot be negative"],
//       default: 5,
//     },
//     maxStockLevel: {
//       type: Number,
//       min: [0, "Maximum stock level cannot be negative"],
//     },
//     supplier: {
//       type: mongoose.Schema.Types.ObjectId,
//       ref: "Supplier",
//     },
//     location: {
//       type: String,
//       trim: true,
//     },
//     lastUpdated: {
//       type: Date,
//       default: Date.now,
//     },
//     compatibleVehicles: [
//       {
//         type: String,
//       },
//     ],
//     unit: {
//       type: String,
//       enum: ["piece", "liter", "kg", "meter", "set"],
//       default: "piece",
//     },
//     status: {
//       type: String,
//       enum: ["In Stock", "Low Stock", "Out of Stock"],
//       default: "In Stock",
//     },
//     updatedBy: {
//       type: mongoose.Schema.Types.ObjectId,
//       ref: "User",
//       required: true,
//     },
//   },
//   {
//     timestamps: true,
//   },
// )

// // Update status based on stock levels
// partSchema.pre("save", function (next) {
//   if (this.currentStock <= 0) {
//     this.status = "Out of Stock"
//   } else if (this.currentStock <= this.minStockLevel) {
//     this.status = "Low Stock"
//   } else {
//     this.status = "In Stock"
//   }
//   this.lastUpdated = new Date()
//   next()
// })

// module.exports = mongoose.model("Part", partSchema)
