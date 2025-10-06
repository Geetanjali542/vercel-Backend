const Supplier = require("../models/Supplier")
const { validationResult } = require("express-validator")

const getAllSuppliers = async (req, res) => {
  try {
    const { search, startDate, endDate } = req.query

    const query = {}

    // Add search filter - Include all relevant fields
    if (search && search.trim()) {
      query.$or = [
        { supplierName: { $regex: search.trim(), $options: "i" } },
        { contactPerson: { $regex: search.trim(), $options: "i" } },
        { contactEmail: { $regex: search.trim(), $options: "i" } },
        { contactPhone: { $regex: search.trim(), $options: "i" } },
        { city: { $regex: search.trim(), $options: "i" } },
        { state: { $regex: search.trim(), $options: "i" } },
        { gstNumber: { $regex: search.trim(), $options: "i" } }
      ]
    }

    // Add date filters - Use createdAt from timestamps
    if (startDate || endDate) {
      query.createdAt = {}
      if (startDate) {
        query.createdAt.$gte = new Date(startDate)
      }
      if (endDate) {
        const endOfDay = new Date(endDate)
        endOfDay.setHours(23, 59, 59, 999)
        query.createdAt.$lte = endOfDay
      }
    }

    console.log("Supplier Query:", JSON.stringify(query, null, 2)) // Debug log

    const suppliers = await Supplier.find(query).sort({ supplierName: 1 })
    
    console.log("Found suppliers:", suppliers.length) // Debug log
    
    // Map supplierName to name for frontend compatibility
    const mappedSuppliers = suppliers.map(supplier => ({
      ...supplier.toObject(),
      name: supplier.supplierName  // Add name field for frontend
    }))
    
    res.json(mappedSuppliers)
  } catch (error) {
    console.error("Error in getAllSuppliers:", error)
    res.status(500).json({ message: "Server error", error: error.message })
  }
} 
// getAllSuppliers(req, res): Retrieves a list of all suppliers. It supports searching across various supplier details (name, contact, email, phone, city, state, GST number) and filtering by the creation date range. It also maps supplierName to name for frontend consistency.


const createSupplier = async (req, res) => {
  try {
    const errors = validationResult(req)
    if (!errors.isEmpty()) {
      console.log("Validation errors:", errors.array())
      return res.status(400).json({ 
        message: "Validation failed",
        errors: errors.array() 
      })
    }

    const supplier = new Supplier(req.body)
    await supplier.save()

    res.status(201).json({
      message: "Supplier created successfully",
      supplier,
    })
  } catch (error) {
    console.error("Server error:", error)
    
    // Handle duplicate key error (MongoDB error)
    if (error.code === 11000) {
      return res.status(400).json({ message: "Supplier with this GST number already exists" })
    }
    
    // Handle Mongoose validation errors
    if (error.name === 'ValidationError') {
      const validationErrors = Object.values(error.errors).map(err => ({
        field: err.path,
        message: err.message
      }))
      return res.status(400).json({ 
        message: "Validation failed", 
        errors: validationErrors 
      })
    }
    
    res.status(500).json({ message: "Server error" })
  }
}
// createSupplier(req, res): Creates a new supplier record. It validates the input data and saves the new supplier to the database. It includes specific error handling for duplicate GST numbers and other Mongoose validation errors.

const updateSupplier = async (req, res) => {
  try {
    const { id } = req.params

    const supplier = await Supplier.findByIdAndUpdate(id, req.body, {
      new: true,
      runValidators: true,
    })

    if (!supplier) {
      return res.status(404).json({ message: "Supplier not found" })
    }

    res.json({
      message: "Supplier updated successfully",
      supplier,
    })
  } catch (error) {
    console.error(error)
    res.status(500).json({ message: "Server error" })
  }
}
// updateSupplier(req, res): Updates an existing supplier's details. It finds the supplier by ID and applies 
// the provided changes, running Mongoose validators to ensure data integrity.

const deleteSupplier = async (req, res) => {
  try {
    const { id } = req.params

    const supplier = await Supplier.findByIdAndDelete(id)
    if (!supplier) {
      return res.status(404).json({ message: "Supplier not found" })
    }

    res.json({ message: "Supplier deleted successfully" })
  } catch (error) {
    console.error(error)
    res.status(500).json({ message: "Server error" })
  }
}
// deleteSupplier(req, res): Deletes a supplier record from the database using its ID.

module.exports = {
  getAllSuppliers,
  createSupplier,
  updateSupplier,
  deleteSupplier,
}
