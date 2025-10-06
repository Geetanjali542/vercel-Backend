// const mongoose = require("mongoose")

// const jobCardSchema = new mongoose.Schema(
//   {
//     jobCardNumber: {
//       type: String,
//       required: true,
//       unique: true,
//       trim: true,
//     },
//     vehicle: {
//       make: String,
//       model: String,
//       registrationNumber: String,
//       vin: String,
//       type: {
//         type: String,
//         enum: ["Small", "Medium", "Large"],
//         required: true,
//       },
//     },
//     customer: {
//       name: String,
//       phone: String,
//       email: String,
//       address: String,
//     },
//     issueDescription: {
//       type: String,
//       required: true,
//       trim: true,
//     },
//     partsUsed: [
//       {
//         part: {
//           type: mongoose.Schema.Types.ObjectId,
//           ref: "Part",
//           required: true,
//         },
//         quantityUsed: {
//           type: Number,
//           required: true,
//           min: 1,
//         },
//         unitPriceAtUse: {
//           type: Number,
//         },
//       },
//     ],
//     servicesPerformed: [
//       {
//         name: String,
//         price: Number,
//       },
//     ],
//     technician: {
//       type: mongoose.Schema.Types.ObjectId,
//       ref: "User",
//     },
//     status: {
//       type: String,
//       enum: ["PENDING", "IN_PROGRESS", "COMPLETED", "BILLED", "CANCELLED"],
//       default: "PENDING",
//     },
//     startDate: {
//       type: Date,
//       default: Date.now,
//     },
//     completionDate: {
//       type: Date,
//     },
//     totalCost: {
//       type: Number,
//       min: 0,
//     },
//     labourCost: {
//       type: Number,
//       default: 0,
//     },
//     discount: {
//       type: Number,
//       default: 0,
//     },
//     taxRate: {
//       type: Number,
//       default: 18,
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

// // Generate job card number if not provided
// jobCardSchema.pre("save", function (next) {
//   if (!this.jobCardNumber) {
//     const date = new Date()
//     const year = date.getFullYear()
//     const month = String(date.getMonth() + 1).padStart(2, "0")
//     const day = String(date.getDate()).padStart(2, "0")
//     const random = Math.floor(Math.random() * 1000)
//       .toString()
//       .padStart(3, "0")
//     this.jobCardNumber = `JC-${year}${month}${day}-${random}`
//   }
//   next()
// })

// module.exports = mongoose.model("JobCard", jobCardSchema)
