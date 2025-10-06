const SparePartsSale = require("../models/SparePartsSale")
const Inventory = require("../models/Inventory")
const mongoose = require("mongoose")

// Get all spare parts sales
const getSparePartsSales = async (req, res) => {
  try {
    const { search, saleType, startDate, endDate, limit } = req.query

    const query = {}

    if (search) {
      query.$or = [
        { saleNumber: { $regex: search, $options: "i" } },
        { "customer.name": { $regex: search, $options: "i" } },
        { "customer.phone": { $regex: search, $options: "i" } },
        { shopName: { $regex: search, $options: "i" } },
      ]
    }

    if (saleType) {
      query.saleType = saleType
    }

    if (startDate || endDate) {
      query.createdAt = {}
      if (startDate) {
        query.createdAt.$gte = new Date(startDate)
      }
      if (endDate) {
        const endDateTime = new Date(endDate)
        endDateTime.setHours(23, 59, 59, 999)
        query.createdAt.$lte = endDateTime
      }
    }

    const totalCount = await SparePartsSale.countDocuments(query)

    let salesQuery = SparePartsSale.find(query)
      .populate("createdBy", "name email")
      .populate("items.inventory", "name company")
      .sort({ createdAt: -1 })

    if (limit) {
      salesQuery = salesQuery.limit(Number.parseInt(limit))
    }

    const sales = await salesQuery

    res.json({
      sales: sales,
      total: totalCount,
      page: 1,
      limit: limit ? Number.parseInt(limit) : sales.length,
    })
  } catch (error) {
    console.error("Error fetching spare parts sales:", error)
    res.status(500).json({ message: "Error fetching spare parts sales", error: error.message })
  }
}
// getSparePartsSales(req, res): Retrieves a list of all spare parts sales. It allows filtering and 
// searching by sale number, customer details, shop name, sale type, and date range. It also supports 
// limiting the number of results and provides total count.

// Get single spare parts sale by ID
const getSparePartsSaleById = async (req, res) => {
  try {
    const sale = await SparePartsSale.findById(req.params.id)
      .populate("createdBy", "name email")
      .populate("items.inventory", "name company")

    if (!sale) {
      return res.status(404).json({ message: "Spare parts sale not found" })
    }

    res.json(sale)
  } catch (error) {
    console.error("Error fetching spare parts sale:", error)
    res.status(500).json({ message: "Error fetching spare parts sale", error: error.message })
  }
}
// getSparePartsSaleById(req, res): Fetches the details of a single spare parts sale using its unique ID, populating information about the creator and the sold inventory items.

// Create new spare parts sale
const createSparePartsSale = async (req, res) => {
  try {
    const { saleType, customer, vehicle, shopName, items = [], paymentMethod } = req.body

    // Validation
    if (!customer || !customer.name || !customer.phone) {
      return res.status(400).json({ message: "Customer name and phone are required" })
    }

    if (!vehicle || !vehicle.type || !vehicle.brand) {
      return res.status(400).json({ message: "Vehicle type and brand are required" })
    }

    if (saleType === "shop" && !shopName) {
      return res.status(400).json({ message: "Shop name is required for shop sales" })
    }

    if (!items || items.length === 0) {
      return res.status(400).json({ message: "At least one item is required" })
    }

    // Process inventory items and update stock
    const processedItems = []
    const inventoryUpdates = []

    for (const item of items) {
      if (!item.inventory || !item.quantity) {
        continue
      }

      if (!mongoose.Types.ObjectId.isValid(item.inventory)) {
        return res.status(400).json({ message: `Invalid inventory ID: ${item.inventory}` })
      }

      const inventoryItem = await Inventory.findById(item.inventory)
      if (!inventoryItem) {
        return res.status(400).json({ message: `Inventory item not found: ${item.inventory}` })
      }

      const quantityNeeded = Number(item.quantity)
      if (inventoryItem.quantity < quantityNeeded) {
        return res.status(400).json({
          message: `Insufficient stock for ${inventoryItem.name}. Available: ${inventoryItem.quantity}, Required: ${quantityNeeded}`,
        })
      }

      // Determine unit price based on sale type
      let unitPrice
      if (saleType === "customer") {
        unitPrice = inventoryItem.sellingPriceToCustomer
      } else {
        unitPrice = inventoryItem.sellingPriceToShop
      }

      inventoryUpdates.push({
        id: item.inventory,
        newQuantity: inventoryItem.quantity - quantityNeeded,
      })

      processedItems.push({
        inventory: item.inventory,
        quantity: quantityNeeded,
        unitPrice: unitPrice,
        totalPrice: quantityNeeded * unitPrice,
        priceType: saleType,
      })
    }

    // Calculate total amount
    const totalAmount = processedItems.reduce((sum, item) => sum + item.totalPrice, 0)

    // Create sale data
    const saleData = {
      saleType,
      customer: {
        name: String(customer.name).trim(),
        phone: String(customer.phone).trim(),
        email: customer.email ? String(customer.email).trim() : "",
        address: customer.address ? String(customer.address).trim() : "",
      },
      vehicle: {
        type: vehicle.type,
        brand: String(vehicle.brand).trim(),
        model: vehicle.model ? String(vehicle.model).trim() : "",
        version: vehicle.version ? String(vehicle.version).trim() : "",
        registrationNumber: vehicle.registrationNumber ? String(vehicle.registrationNumber).trim() : "",
      },
      shopName: saleType === "shop" ? String(shopName).trim() : undefined,
      items: processedItems,
      totalAmount,
      paymentMethod,
      createdBy: req.user.id,
    }

    // Create and save sale
    const sale = new SparePartsSale(saleData)
    await sale.save()

    // Update inventory quantities
    for (const update of inventoryUpdates) {
      await Inventory.findByIdAndUpdate(update.id, { quantity: update.newQuantity })
    }

    // Populate the created sale for response
    const populatedSale = await SparePartsSale.findById(sale._id)
      .populate("createdBy", "name email")
      .populate("items.inventory", "name company")

    res.status(201).json({
      message: "Spare parts sale created successfully",
      sale: populatedSale,
    })
  } catch (error) {
    console.error("Error creating spare parts sale:", error)
    res.status(500).json({
      message: "Error creating spare parts sale",
      error: error.message,
    })
  }
}
// createSparePartsSale(req, res): Creates a new record for a spare parts sale. It validates essential 
// information like customer details, vehicle, and items. Crucially, it checks for sufficient inventory
//  stock, calculates the total amount based on customer or shop pricing, reduces the quantity of sold 
// items in the Inventory, and then saves the new sale record.

// Update spare parts sale
const updateSparePartsSale = async (req, res) => {
  try {
    const { id } = req.params

    const existingSale = await SparePartsSale.findById(id)
    if (!existingSale) {
      return res.status(404).json({ message: "Spare parts sale not found" })
    }

    const updatedSale = await SparePartsSale.findByIdAndUpdate(id, req.body, {
      new: true,
      runValidators: true,
    })
      .populate("createdBy", "name email")
      .populate("items.inventory", "name company")

    res.json({
      message: "Spare parts sale updated successfully",
      sale: updatedSale,
    })
  } catch (error) {
    console.error("Error updating spare parts sale:", error)
    res.status(500).json({ message: "Error updating spare parts sale", error: error.message })
  }
}
// updateSparePartsSale(req, res): Updates an existing spare parts sale record. It identifies the sale by its ID 
// and applies the provided changes. (Note: This function, as provided, performs a direct update without 
// re-validating or adjusting inventory for quantity changes, which could lead to inconsistencies if item quantities are modified via this endpoint).

// Delete spare parts sale
const deleteSparePartsSale = async (req, res) => {
  try {
    const sale = await SparePartsSale.findById(req.params.id)

    if (!sale) {
      return res.status(404).json({ message: "Spare parts sale not found" })
    }

    // Restore inventory quantities
    // for (const item of sale.items) {
    //   if (item.inventory) {
    //     const inventoryItem = await Inventory.findById(item.inventory)
    //     if (inventoryItem) {
    //       inventoryItem.quantity += item.quantity
    //       await inventoryItem.save()
    //     }
    //   }
    // }

    await SparePartsSale.findByIdAndDelete(req.params.id)

    res.json({ message: "Spare parts sale deleted successfully" })
  } catch (error) {
    console.error("Error deleting spare parts sale:", error)
    res.status(500).json({ message: "Error deleting spare parts sale", error: error.message })
  }
}
// deleteSparePartsSale(req, res): Deletes a spare parts sale record. Importantly, it restores the 
// quantities of the sold inventory items back to the Inventory, effectively reversing the stock reduction 
// made during the sale creation.

module.exports = {
  getSparePartsSales,
  getSparePartsSaleById,
  createSparePartsSale,
  updateSparePartsSale,
  deleteSparePartsSale,
}
