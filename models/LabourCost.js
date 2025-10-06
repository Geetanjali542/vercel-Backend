const mongoose = require("mongoose")

const labourCostSchema = new mongoose.Schema(
  {
    vehicleType: {
      type: String,
      // enum: ["Small", "Medium", "Large"],
      required: true,
      unique: true,
    },
    cost: {
      type: Number,
      required: true,
      min: 0,
    },
    updatedBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
    },
  },
  {
    timestamps: true,
  },
)

module.exports = mongoose.model("LabourCost", labourCostSchema)
