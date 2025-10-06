const LabourCost = require("../models/LabourCost")
const { validationResult } = require("express-validator")

const getLabourCosts = async (req, res) => {
  try {
    const labourCosts = await LabourCost.find().populate("updatedBy", "name")
    res.json(labourCosts)
  } catch (error) {
    console.error(error)
    res.status(500).json({ message: "Server error" })
  }
}
// getLabourCosts(req, res): Retrieves all labor cost entries from the database and populates information 
// about the user who last updated each entry.

const updateLabourCost = async (req, res) => {
  try {
    const errors = validationResult(req)
    if (!errors.isEmpty()) {
      return res.status(400).json({ errors: errors.array() })
    }

    const { vehicleType, cost } = req.body

    const labourCost = await LabourCost.findOneAndUpdate(
      { vehicleType },
      { cost, updatedBy: req.user._id },
      { new: true, upsert: true, runValidators: true },
    ).populate("updatedBy", "name")

    res.json({
      message: "Labour cost updated successfully",
      labourCost,
    })
  } catch (error) {
    console.error(error)
    res.status(500).json({ message: "Server error" })
  }
}
// updateLabourCost(req, res): Updates the labor cost for a specific vehicleType. If a LabourCost entry for the 
// given vehicleType doesn't exist, it creates a new one (due to upsert: true). It also records who updated it.

module.exports = {
  getLabourCosts,
  updateLabourCost,
}
