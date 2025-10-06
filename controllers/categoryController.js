const Category = require("../models/Category")
const { validationResult } = require("express-validator")

const getAllCategories = async (req, res) => {
  try {
    const { search, startDate, endDate } = req.query

    const query = {}

    // Add search filter
    if (search && search.trim()) {
      query.name = { $regex: search.trim(), $options: "i" }
    }

    // Add date filters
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

    const categories = await Category.find(query).sort({ name: 1 })
    res.json(categories)
  } catch (error) {
    console.error(error)
    res.status(500).json({ message: "Server error" })
  }
}
// getAllCategories(req, res): Retrieves all inventory categories. It supports filtering by a search term 
// (category name) and a date range (creation date), and sorts the results by name.

const createCategory = async (req, res) => {
  try {
    const errors = validationResult(req)
    if (!errors.isEmpty()) {
      return res.status(400).json({ errors: errors.array() })
    }

    const { name, description } = req.body

    const existingCategory = await Category.findOne({ name })
    if (existingCategory) {
      return res.status(400).json({ message: "Category already exists" })
    }

    const category = new Category({ name, description })
    await category.save()

    res.status(201).json({
      message: "Category created successfully",
      category,
    })
  } catch (error) {
    console.error(error)
    res.status(500).json({ message: "Server error" })
  }
}
// createCategory(req, res): Creates a new inventory category. It validates the input, checks if a 
// category with the same name already exists, and then saves the new category to the database.

const updateCategory = async (req, res) => {
  try {
    const { id } = req.params
    const { name, description } = req.body

    const category = await Category.findByIdAndUpdate(id, { name, description }, { new: true, runValidators: true })

    if (!category) {
      return res.status(404).json({ message: "Category not found" })
    }

    res.json({
      message: "Category updated successfully",
      category,
    })
  } catch (error) {
    console.error(error)
    res.status(500).json({ message: "Server error" })
  }
}
// updateCategory(req, res): Updates an existing inventory category identified by its ID. It allows changing the 
// category's name and description.

const deleteCategory = async (req, res) => {
  try {
    const { id } = req.params

    const category = await Category.findByIdAndDelete(id)
    if (!category) {
      return res.status(404).json({ message: "Category not found" })
    }

    res.json({ message: "Category deleted successfully" })
  } catch (error) {
    console.error(error)
    res.status(500).json({ message: "Server error" })
  }
}
// deleteCategory(req, res): Deletes an inventory category by its ID.

module.exports = {
  getAllCategories,
  createCategory,
  updateCategory,
  deleteCategory,
}
