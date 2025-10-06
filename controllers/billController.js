const Bill = require("../models/Bill")
const Inventory = require("../models/Inventory")
const mongoose = require("mongoose")
const Task = require("../models/Task")


const getBills = async (req, res) => {
  try {
    const { search, status, startDate, endDate, limit } = req.query
    
    // Build the query object
    let query = {}
    
    // Handle search across multiple fields
    if (search) {
      query.$or = [
        { billNumber: { $regex: search, $options: 'i' } },
        { 'customer.name': { $regex: search, $options: 'i' } },
        { 'customer.phone': { $regex: search, $options: 'i' } },
        { 'vehicle.make': { $regex: search, $options: 'i' } },
        { 'vehicle.model': { $regex: search, $options: 'i' } },
        { 'vehicle.registrationNumber': { $regex: search, $options: 'i' } }
      ]
    }
    
    // Handle status filter
    if (status) {
      query.status = status
    }
    
    // Handle date range filter
    if (startDate || endDate) {
      query.createdAt = {}
      if (startDate) {
        query.createdAt.$gte = new Date(startDate)
      }
      if (endDate) {
        // Set end date to end of day
        const endDateTime = new Date(endDate)
        endDateTime.setHours(23, 59, 59, 999)
        query.createdAt.$lte = endDateTime
      }
    }
    
    // Get total count for pagination
    const totalCount = await Bill.countDocuments(query)
    
    // Build the main query
    let billsQuery = Bill.find(query)
      .populate("createdBy", "name email")
      .populate("assignedLabour", "name")
      .populate("items.inventory", "name company")
      .sort({ createdAt: -1 }) // Sort by newest first
    
    // Apply limit if specified (for dashboard)
    if (limit) {
      billsQuery = billsQuery.limit(parseInt(limit))
    }
    
    // Execute the query
    const bills = await billsQuery
    
    // Return the expected structure
    res.json({
      bills: bills,
      total: totalCount,
      page: 1,
      limit: limit ? parseInt(limit) : bills.length
    })
  } catch (error) {
    console.error("Error fetching bills:", error)
    res.status(500).json({ message: "Error fetching bills", error: error.message })
  }
}
const getBillById = async (req, res) => {
  try {
    const bill = await Bill.findById(req.params.id)
      .populate("createdBy", "name email")
      .populate("assignedLabour", "name")
      .populate("items.inventory", "name company")

    if (!bill) {
      return res.status(404).json({ message: "Bill not found" })
    }

    res.json(bill)
  } catch (error) {
    console.error("Error fetching bill:", error)
    res.status(500).json({ message: "Error fetching bill", error: error.message })
  }
}
const createBill = async (req, res) => {
  try {
    const {
      customer,
      vehicle,
      services = [],
      items = [],
      labourCost = 0,
      discount = 0,
      taxRate = 18,
      assignedLabour,
      taskNumber,
      isPrefilledData = false, 
      shopName, 
    } = req.body

    // Validate customer and vehicle existence
    if (!customer || !customer.name || !customer.phone) {
      return res.status(400).json({ message: "Customer name and phone are required" })
    }
    if (!vehicle || !vehicle.brand || !vehicle.registrationNumber) {
      return res.status(400).json({ message: "Vehicle brand and registration number are required" })
    }

    // Generate unique bill number
    let billNumber
    let isUnique = false
    let attempts = 0
    const maxAttempts = 10

    while (!isUnique && attempts < maxAttempts) {
      const date = new Date()
      const year = date.getFullYear().toString().slice(-2)
      const month = String(date.getMonth() + 1).padStart(2, "0")
      const day = String(date.getDate()).padStart(2, "0")
      const random = Math.floor(Math.random() * 1000)
        .toString()
        .padStart(3, "0")
      const generatedBillNumber = `BILL-${year}${month}${day}-${random}`

      const existingBill = await Bill.findOne({ billNumber: generatedBillNumber })
      if (!existingBill) {
        billNumber = generatedBillNumber
        isUnique = true
      }
      attempts++
    }

    if (!isUnique) {
      return res.status(500).json({ message: "Unable to generate unique bill number" })
    }

    const labourCostNum = Number(labourCost)
    const discountNum = Number(discount)
    const taxRateNum = Number(taxRate)

    // Process inventory items for bill creation (always needed for the bill record)
    const processedItems = []
    const inventoryUpdates = [] // This array will only be populated if not prefilled data

    if (Array.isArray(items)) {
      for (const item of items) {
        if (!item.inventory || !item.quantity) {
          continue
        }

        // Validate inventory ID (always needed for a valid bill reference)
        if (!mongoose.Types.ObjectId.isValid(item.inventory)) {
          return res.status(400).json({ message: `Invalid inventory ID: ${item.inventory}` })
        }

        const inventoryItem = await Inventory.findById(item.inventory)
        if (!inventoryItem) {
          return res.status(400).json({ message: `Inventory item not found: ${item.inventory}` })
        }

        const quantityNeeded = Number(item.quantity)

        // Only perform stock validation and prepare for update if not prefilled data
        if (!isPrefilledData) {
          if (inventoryItem.quantity < quantityNeeded) {
            return res.status(400).json({
              message: `Insufficient stock for ${inventoryItem.name}. Available: ${inventoryItem.quantity}, Required: ${quantityNeeded}`,
            })
          }

          // Store inventory update for later
          inventoryUpdates.push({
            id: item.inventory,
            newQuantity: inventoryItem.quantity - quantityNeeded,
          })
        }

        processedItems.push({
          inventory: item.inventory,
          quantity: quantityNeeded,
          // Use provided unitPrice or default to inventory's sellingPriceToCustomer
          unitPrice: Number(item.unitPrice) || inventoryItem.sellingPriceToCustomer,
          totalPrice:
            Number(item.totalPrice) ||
            quantityNeeded * (Number(item.unitPrice) || inventoryItem.sellingPriceToCustomer),
        })
      }
    }

    // Process services
    const processedServices = Array.isArray(services)
      ? services.map((service) => ({
          name: service.name || "",
          price: Number(service.price) || 0,
          vehicleType: service.vehicleType || vehicle.type || "Unknown",
        }))
      : []

    // Calculate totals
    const itemsTotal = processedItems.reduce((sum, item) => sum + item.totalPrice, 0)
    const servicesTotal = processedServices.reduce((sum, service) => sum + service.price, 0)

    const subtotal = itemsTotal + servicesTotal + labourCostNum
    const discountAmount = (subtotal * discountNum) / 100
    const subtotalAfterDiscount = subtotal - discountAmount
    const taxAmount = (subtotalAfterDiscount * taxRateNum) / 100
    const totalAmount = subtotalAfterDiscount + taxAmount

    // Create bill data
    const billData = {
      billNumber,
      customer: {
        name: String(customer.name).trim(),
        phone: String(customer.phone).trim(),
        email: customer.email ? String(customer.email).trim() : "",
        address: customer.address ? String(customer.address).trim() : "",
      },
      shopName: shopName || '',
      vehicle: {
        type: vehicle.type || "Moped",
        brand: String(vehicle.brand).trim(),
        model: String(vehicle.model).trim(),
        version: String(vehicle.version).trim(),
        year: Number(vehicle.year) || new Date().getFullYear(),
        registrationNumber: String(vehicle.registrationNumber).trim().toUpperCase(),
      },
      services: processedServices,
      items: processedItems,
      labourCost: labourCostNum,
      discount: discountNum,
      taxRate: taxRateNum,
      subtotal,
      taxAmount,
      totalAmount,
      status: "Draft",
      createdBy: req.user.id,
      assignedLabour: assignedLabour && mongoose.Types.ObjectId.isValid(assignedLabour) ? assignedLabour : null,
      taskNumber: taskNumber || null,
      isPrefilledData: isPrefilledData || false, // Add this line
    }

    console.log("Creating bill with data:", JSON.stringify(billData, null, 2))

    // Create and save bill
    const bill = new Bill(billData)
    await bill.save()

    // Only update inventory quantities if not prefilled data
    // if (!isPrefilledData) {
    //   for (const update of inventoryUpdates) {
    //     await Inventory.findByIdAndUpdate(update.id, { quantity: update.newQuantity })
    //   }
    // }


    if (!isPrefilledData && inventoryUpdates.length > 0) {
  for (const update of inventoryUpdates) {
    await Inventory.findByIdAndUpdate(update.id, { quantity: update.newQuantity })
  }
}

    res.status(201).json({ message: "Bill created successfully", bill })
  } catch (error) {
    console.error("Error creating bill:", error)
    res.status(500).json({ message: "Error creating bill", error: error.message })
  }
}
const updateBillStatus = async (req, res) => {
  try {
    const { status } = req.body
    const validStatuses = [ "Draft", "Paid"]

    if (!validStatuses.includes(status)) {
      return res.status(400).json({ message: "Invalid status. Must be one of: " + validStatuses.join(", ") })
    }

    const bill = await Bill.findByIdAndUpdate(req.params.id, { status }, { new: true, runValidators: true })
      .populate("createdBy", "name email")
      .populate("assignedLabour", "name")
      .populate("items.inventory", "name company")

    if (!bill) {
      return res.status(404).json({ message: "Bill not found" })
    }

    res.json({ message: "Bill status updated successfully", bill })
  } catch (error) {
    console.error("Error updating bill status:", error)
    res.status(500).json({ message: "Error updating bill status", error: error.message })
  }
}
const deleteBill = async (req, res) => {
  try {
    const bill = await Bill.findById(req.params.id)

    if (!bill) {
      return res.status(404).json({ message: "Bill not found" })
    }

    // Restore inventory quantities if bill is being deleted
    // for (const item of bill.items) {
    //   if (item.inventory) {
    //     const inventoryItem = await Inventory.findById(item.inventory)
    //     if (inventoryItem) {
    //       inventoryItem.quantity += item.quantity
    //       await inventoryItem.save()
    //     }
    //   }
    // }

    await Bill.findByIdAndDelete(req.params.id)

    res.json({ message: "Bill deleted successfully" })
  } catch (error) {
    console.error("Error deleting bill:", error)
    res.status(500).json({ message: "Error deleting bill", error: error.message })
  }
}
const updateBill = async (req, res) => {
  try {
    const { id } = req.params
        const existingBill = await Bill.findById(id)
    if (!existingBill) {
      return res.status(404).json({ message: "Bill not found" })
    }
    
    // Update the bill
    const updatedBill = await Bill.findByIdAndUpdate(
      id, 
      req.body, 
      { 
        new: true,
        runValidators: true 
      }
    )
    
    res.json(updatedBill)
  } catch (error) {
    console.error("Error updating bill:", error)
    res.status(500).json({ message: "Server error" })
  }
}
const getTaskForBill = async (req, res) => {
  try {
    const { taskNumber } = req.params;
    
    const task = await Task.findOne({ taskNumber })
      .populate('inventoryItems.inventory', 'name company sellingPrice')
      .populate('services.service', 'name price vehicleType')
      .populate('assignedTo', 'name')
      .populate('assignedBy', 'name');
    
    if (!task) {
      return res.status(404).json({ message: "Task not found" });
    }
    
    // Transform task data to bill format
    const billData = {
      customer: task.customer,
      vehicle: {
        type: task.vehicle.type, // This will be "Moped" or "Bike"
        brand: task.vehicle.brand || '',
        model: task.vehicle.model || '',
        version: task.vehicle.version || '', // Add version field
        year: task.vehicle.purchaseDate ? new Date(task.vehicle.purchaseDate).getFullYear() : new Date().getFullYear(),
        registrationNumber: task.vehicle.plateNumber || '' // Map plateNumber to registrationNumber
      },
      services: task.services.map(service => ({
        name: service.name,
        price: service.price,
        vehicleType: service.vehicleType
      })),
      items: task.inventoryItems.map(item => ({
        inventory: item.inventory._id,
        inventoryName: item.inventory.name,
        inventoryCompany: item.inventory.company,
        quantity: item.quantity,
        unitPrice: item.unitPrice,
        totalPrice: item.totalPrice
      })),
      labourCost: task.labourCost || 0,
      assignedLabour: task.assignedTo?._id,
      taskNumber: task.taskNumber
    };
    
    res.json(billData);
  } catch (error) {
    console.error("Error fetching task for bill:", error);
    res.status(500).json({ message: "Error fetching task", error: error.message });
  }
};
const getSparePartsSaleForBill = async (req, res) => {
  try {
    const { saleNumber } = req.params;
    
    // Find spare parts sale by saleNumber and populate inventory
    const sale = await SparePartsSale.findOne({ saleNumber })
      .populate('items.inventory', 'name company sellingPrice')
      .populate('createdBy', 'name');
    
    if (!sale) {
      return res.status(404).json({ message: "Spare parts sale not found" });
    }
    
    // Transform sale data to bill format
    const billData = {
      customer: sale.customer,
      vehicle: {
        type: sale.vehicle.type, // This will be "Moped" or "Bike"
        brand: sale.vehicle.brand || '',
        model: sale.vehicle.model || '',
        version: sale.vehicle.version || '', // Add version field
        year: new Date().getFullYear(), // Default to current year
        registrationNumber: sale.vehicle.registrationNumber || ''
      },
      items: sale.items.map(item => ({
        inventory: item.inventory._id,
        inventoryName: item.inventory.name,
        inventoryCompany: item.inventory.company,
        quantity: item.quantity,
        unitPrice: item.unitPrice,
        totalPrice: item.totalPrice
      })),
      shopName: sale.shopName || '', // Include shop name
      saleType: sale.saleType,
      saleNumber: sale.saleNumber
    };
    
    res.json(billData);
  } catch (error) {
    console.error("Error fetching spare parts sale for bill:", error);
    res.status(500).json({ message: "Error fetching spare parts sale", error: error.message });
  }
};
module.exports = {
  getBills,
  getBillById,
  createBill,
  updateBillStatus,
  deleteBill,
  updateBill,
  getTaskForBill,
  getSparePartsSaleForBill,
}
