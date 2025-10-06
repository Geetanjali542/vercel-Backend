const Part = require("../models/Part")
const Transaction = require("../models/Transaction")
const { validationResult } = require("express-validator")

const getAllParts = async (req, res) => {
  try {
    const { page = 1, limit = 10, search, category, status, supplier } = req.query

    const query = {}

    if (search) {
      query.$or = [
        { name: { $regex: search, $options: "i" } },
        { sku: { $regex: search, $options: "i" } },
        { brand: { $regex: search, $options: "i" } },
      ]
    }

    if (category) query.category = category
    if (status) query.status = status
    if (supplier) query.supplier = supplier

    const parts = await Part.find(query)
      .populate("category", "name")
      .populate("supplier", "name")
      .populate("updatedBy", "name")
      .sort({ createdAt: -1 })
      .limit(limit * 1)
      .skip((page - 1) * limit)

    const total = await Part.countDocuments(query)

    res.json({
      parts,
      totalPages: Math.ceil(total / limit),
      currentPage: page,
      total,
    })
  } catch (error) {
    console.error(error)
    res.status(500).json({ message: "Server error" })
  }
}
// getAllParts(req, res): Retrieves a paginated list of all spare parts. It supports searching by name, 
// SKU, or brand, and filtering by category, status, and supplier. It also populates related category, supplier, 
// and update user details.

const createPart = async (req, res) => {
  try {
    const errors = validationResult(req)
    if (!errors.isEmpty()) {
      return res.status(400).json({ errors: errors.array() })
    }

    const part = new Part({
      ...req.body,
      updatedBy: req.user._id,
    })

    await part.save()
    await part.populate([
      { path: "category", select: "name" },
      { path: "supplier", select: "name" },
      { path: "updatedBy", select: "name" },
    ])

    // Create initial stock transaction if currentStock > 0
    if (part.currentStock > 0) {
      const transaction = new Transaction({
        part: part._id,
        transactionType: "IN",
        quantity: part.currentStock,
        reference: "Initial Stock",
        user: req.user._id,
        unitPrice: part.unitPrice,
        totalValue: part.currentStock * part.unitPrice,
      })
      await transaction.save()
    }

    res.status(201).json({
      message: "Part created successfully",
      part,
    })
  } catch (error) {
    console.error(error)
    res.status(500).json({ message: "Server error" })
  }
}
// createPart(req, res): Creates a new spare part record. It validates the input, saves the new part, and,
//  if the initial stock is greater than zero, records an "Initial Stock" transaction for auditing purposes.

const updatePart = async (req, res) => {
  try {
    const { id } = req.params
    const updates = { ...req.body, updatedBy: req.user._id }

    const part = await Part.findByIdAndUpdate(id, updates, {
      new: true,
      runValidators: true,
    }).populate([
      { path: "category", select: "name" },
      { path: "supplier", select: "name" },
      { path: "updatedBy", select: "name" },
    ])

    if (!part) {
      return res.status(404).json({ message: "Part not found" })
    }

    res.json({
      message: "Part updated successfully",
      part,
    })
  } catch (error) {
    console.error(error)
    res.status(500).json({ message: "Server error" })
  }
}
// updatePart(req, res): Updates an existing spare part's details. It identifies the part by its ID,
// applies the provided updates, and ensures related populated fields are refreshed.

const deletePart = async (req, res) => {
  try {
    const { id } = req.params

    const part = await Part.findByIdAndDelete(id)
    if (!part) {
      return res.status(404).json({ message: "Part not found" })
    }

    res.json({ message: "Part deleted successfully" })
  } catch (error) {
    console.error(error)
    res.status(500).json({ message: "Server error" })
  }
}
// deletePart(req, res): Deletes a spare part record by its ID.


const getLowStockParts = async (req, res) => {
  try {
    const lowStockParts = await Part.find({
      $or: [{ status: "Low Stock" }, { status: "Out of Stock" }],
    })
      .populate("category", "name")
      .populate("supplier", "name")
      .populate("updatedBy", "name")

    res.json(lowStockParts)
  } catch (error) {
    console.error(error)
    res.status(500).json({ message: "Server error" })
  }
}
// getLowStockParts(req, res): Fetches all spare parts that are categorized as "Low Stock" or "Out of Stock," helping in inventory management.

const adjustStock = async (req, res) => {
  try {
    const { id } = req.params
    const { quantity, type, reason } = req.body

    const part = await Part.findById(id)
    if (!part) {
      return res.status(404).json({ message: "Part not found" })
    }

    const transactionType = type === "increase" ? "ADJUSTMENT_IN" : "ADJUSTMENT_OUT"
    const adjustmentQuantity = Math.abs(quantity)

    // Update stock
    if (type === "increase") {
      part.currentStock += adjustmentQuantity
    } else {
      if (part.currentStock < adjustmentQuantity) {
        return res.status(400).json({ message: "Insufficient stock for adjustment" })
      }
      part.currentStock -= adjustmentQuantity
    }

    await part.save()

    // Create transaction record
    const transaction = new Transaction({
      part: part._id,
      transactionType,
      quantity: adjustmentQuantity,
      reason,
      user: req.user._id,
      unitPrice: part.unitPrice,
      totalValue: adjustmentQuantity * part.unitPrice,
    })
    await transaction.save()

    await part.populate([
      { path: "category", select: "name" },
      { path: "supplier", select: "name" },
      { path: "updatedBy", select: "name" },
    ])

    res.json({
      message: "Stock adjusted successfully",
      part,
    })
  } catch (error) {
    console.error(error)
    res.status(500).json({ message: "Server error" })
  }
}
// adjustStock(req, res): Manually adjusts the currentStock of a specific part. It supports increasing or decreasing stock, validates the quantity, and creates a corresponding "ADJUSTMENT_IN" or "ADJUSTMENT_OUT" Transaction record with a reason for auditing.

module.exports = {
  getAllParts,
  createPart,
  updatePart,
  deletePart,
  getLowStockParts,
  adjustStock,
}
