const Inventory = require("../models/Inventory")
const Category = require("../models/Category")
const Supplier = require("../models/Supplier")
const Transaction = require("../models/Transaction")
const { validationResult } = require("express-validator")
const mongoose = require("mongoose")

const getAllInventory = async (req, res) => {
  try {
    const { page = 1, limit = 10, search, category, status, supplier } = req.query

    const query = {}

    if (search) {
      // Enhanced search functionality
      const searchRegex = new RegExp(search, "i")
      query.$or = [
        { name: searchRegex },
        { sku: searchRegex },
        { company: searchRegex },
        { invoiceNumber: searchRegex },
        { description: searchRegex },
      ]

      // Search in populated fields
      const categories = await Category.find({ name: searchRegex }).select("_id")
      const suppliers = await Supplier.find({ supplierName: searchRegex }).select("_id")

      if (categories.length > 0) {
        query.$or.push({ category: { $in: categories.map((c) => c._id) } })
      }

      if (suppliers.length > 0) {
        query.$or.push({ supplier: { $in: suppliers.map((s) => s._id) } })
      }
    }

    if (category) query.category = category
    if (status) query.status = status
    if (supplier) query.supplier = supplier

    const inventory = await Inventory.find(query)
      .populate("category", "name")
      .populate("supplier", "supplierName")
      .populate("updatedBy", "name")
      .sort({ createdAt: -1 })
      .limit(limit * 1)
      .skip((page - 1) * limit)

    const total = await Inventory.countDocuments(query)

    res.json({
      inventory,
      totalPages: Math.ceil(total / limit),
      currentPage: page,
      total,
    })
  } catch (error) {
    console.error(error)
    res.status(500).json({ message: "Server error" })
  }
}
// getAllInventory(req, res): Retrieves a paginated list of all inventory items. It supports comprehensive 
// searching across various fields (name, SKU, company, invoice number, description, category name, supplier name)
//  and filtering by category, status, and supplier.

const createInventoryItem = async (req, res) => {
  try {
    const errors = validationResult(req)
    if (!errors.isEmpty()) {
      return res.status(400).json({ errors: errors.array() })
    }

    const inventoryData = {
      ...req.body,
      updatedBy: req.user._id,
    }

    // Validate required fields
    if (
      !inventoryData.name ||
      !inventoryData.category ||
      !inventoryData.unit ||
      !inventoryData.costPrice ||
      !inventoryData.mrp ||
      !inventoryData.sellingPriceToCustomer ||
      !inventoryData.sellingPriceToShop ||
      inventoryData.quantity === undefined ||
      !inventoryData.invoiceNumber
    ) {
      return res.status(400).json({
        message:
          "Missing required fields: name, category, unit, costPrice, mrp, sellingPriceToCustomer, sellingPriceToShop, quantity, invoiceNumber",
      })
    }

    // Ensure category is a valid ObjectId
    if (!mongoose.Types.ObjectId.isValid(inventoryData.category)) {
      return res.status(400).json({
        message: "Invalid category ID",
      })
    }

    // Ensure supplier is a valid ObjectId if provided
    if (inventoryData.supplier && !mongoose.Types.ObjectId.isValid(inventoryData.supplier)) {
      return res.status(400).json({
        message: "Invalid supplier ID",
      })
    }

    const inventoryItem = new Inventory(inventoryData)

    await inventoryItem.save()
    await inventoryItem.populate([
      { path: "category", select: "name" },
      { path: "supplier", select: "supplierName" },
      { path: "updatedBy", select: "name" },
    ])

    // Create initial stock transaction if quantity > 0
    if (inventoryItem.quantity > 0) {
      const transaction = new Transaction({
        part: inventoryItem._id,
        transactionType: "IN",
        quantity: inventoryItem.quantity,
        reference: inventoryItem.invoiceNumber
          ? `Initial Stock - Invoice: ${inventoryItem.invoiceNumber}`
          : "Initial Stock",
        user: req.user._id,
        unitPrice: inventoryItem.costPrice,
        totalValue: inventoryItem.quantity * inventoryItem.costPrice,
      })
      await transaction.save()
    }

    res.status(201).json({
      message: "Inventory item created successfully",
      item: inventoryItem,
    })
  } catch (error) {
    console.error(error)
    res.status(500).json({ message: "Server error" })
  }
}
// createInventoryItem(req, res): Creates a new inventory item. It validates the provided data, ensures required 
// fields are present and IDs are valid, saves the item, and importantly, creates an initial "IN" stock 
// Transaction record for the item's starting quantity.

const getInventoryByInvoiceNumber = async (req, res) => {
  try {
    const { invoiceNumber } = req.params

    if (!invoiceNumber) {
      return res.status(400).json({ message: "Invoice number is required" })
    }

    const inventory = await Inventory.find({
      invoiceNumber: { $regex: invoiceNumber, $options: "i" },
    })
      .populate("category", "name")
      .populate("supplier", "supplierName")
      .populate("updatedBy", "name")
      .sort({ createdAt: -1 })

    res.json({
      inventory,
      total: inventory.length,
    })
  } catch (error) {
    console.error(error)
    res.status(500).json({ message: "Server error" })
  }
}
// getInventoryByInvoiceNumber(req, res): Fetches all inventory items associated with a specific invoice number, 
// useful for managing stock received from a particular supplier shipment.


const updateInventoryItem = async (req, res) => {
  try {
    const { id } = req.params
    const updates = { ...req.body, updatedBy: req.user._id }

    // Validate price relationships if prices are being updated
    // if (updates.sellingPriceToCustomer && updates.mrp && updates.sellingPriceToCustomer > updates.mrp) {
    //   return res.status(400).json({
    //     message: "Selling price to customer cannot exceed MRP",
    //   })
    // }

    // if (updates.sellingPriceToShop && updates.mrp && updates.sellingPriceToShop > updates.mrp) {
    //   return res.status(400).json({
    //     message: "Selling price to shop cannot exceed MRP",
    //   })
    // }

    // if (updates.costPrice && updates.sellingPriceToCustomer && updates.costPrice > updates.sellingPriceToCustomer) {
    //   return res.status(400).json({
    //     message: "Cost price cannot exceed selling price to customer",
    //   })
    // }

    // if (updates.costPrice && updates.sellingPriceToShop && updates.costPrice > updates.sellingPriceToShop) {
    //   return res.status(400).json({
    //     message: "Cost price cannot exceed selling price to shop",
    //   })
    // }

    // Ensure category is a valid ObjectId if provided
    if (updates.category && !mongoose.Types.ObjectId.isValid(updates.category)) {
      return res.status(400).json({
        message: "Invalid category ID",
      })
    }

    // Ensure supplier is a valid ObjectId if provided
    if (updates.supplier && !mongoose.Types.ObjectId.isValid(updates.supplier)) {
      return res.status(400).json({
        message: "Invalid supplier ID",
      })
    }

    const inventoryItem = await Inventory.findByIdAndUpdate(id, updates, {
      new: true,
      runValidators: true,
    }).populate([
      { path: "category", select: "name" },
      { path: "supplier", select: "supplierName" },
      { path: "updatedBy", select: "name" },
    ])

    if (!inventoryItem) {
      return res.status(404).json({ message: "Inventory item not found" })
    }

    res.json({
      message: "Inventory item updated successfully",
      item: inventoryItem,
    })
  } catch (error) {
    console.error(error)
    res.status(500).json({ message: "Server error" })
  }
}
// updateInventoryItem(req, res): Updates an existing inventory item's details. It validates input, ensures 
// valid category and supplier IDs if provided, and saves the changes. (Price validation rules are commented 
// out but indicate potential future functionality).

const deleteInventoryItem = async (req, res) => {
  try {
    const { id } = req.params

    const inventoryItem = await Inventory.findByIdAndDelete(id)
    if (!inventoryItem) {
      return res.status(404).json({ message: "Inventory item not found" })
    }

    res.json({ message: "Inventory item deleted successfully" })
  } catch (error) {
    console.error(error)
    res.status(500).json({ message: "Server error" })
  }
}
// deleteInventoryItem(req, res): Deletes an inventory item by its ID.

// const getLowStockItems = async (req, res) => {
//   try {
//     const lowStockItems = await Inventory.find({
//       $or: [{ status: "Low Stock" }, { status: "Out of Stock" }],
//     })
//       .populate("category", "name")
//       .populate("supplier", "supplierName")
//       .populate("updatedBy", "name")

//     res.json(lowStockItems)
//   } catch (error) {
//     console.error(error)
//     res.status(500).json({ message: "Server error" })
//   }
// }



const getLowStockItems = async (req, res) => {
  try {
    const { page = 1, limit = 10, search, category, supplier } = req.query;

    // const query = {
    //   status: "Low Stock"
    // };

    const query = {
      status: { $in: ["Low Stock", "Out of Stock"] }
    };

    // Add search/filter capabilities for low stock items if needed
    if (search) {
      const searchRegex = new RegExp(search, "i");
      query.$or = [
        { name: searchRegex },
        { sku: searchRegex },
        { company: searchRegex },
        { invoiceNumber: searchRegex },
        { description: searchRegex },
      ];
    }
    if (category) query.category = category;
    if (supplier) query.supplier = supplier;

    const lowStockItems = await Inventory.find(query)
      .populate('category', 'name')
      .populate('supplier', 'supplierName')
      .skip((page - 1) * limit)
      .limit(parseInt(limit))
      .sort({ name: 1 }); // Sort by name for consistent display

    const totalItems = await Inventory.countDocuments(query);

    res.json({
      items: lowStockItems,
      totalItems,
      totalPages: Math.ceil(totalItems / limit),
      currentPage: parseInt(page),
    });
  } catch (error) {
    console.error("Error fetching low stock items:", error);
    res.status(500).json({ message: "Server error" });
  }
};


// getLowStockItems(req, res): Retrieves a list of inventory items whose status is either "Low Stock" 
// or "Out of Stock", helping with stock management.

const getCategories = async (req, res) => {
  try {
    const categories = await Category.find().sort({ name: 1 })
    res.json(categories)
  } catch (error) {
    console.error(error)
    res.status(500).json({ message: "Server error" })
  }
}
// getCategories(req, res): Fetches a sorted list of all available inventory categories, typically for
// populating dropdowns or filters.

const getSuppliers = async (req, res) => {
  try {
    const suppliers = await Supplier.find().sort({ supplierName: 1 })
    res.json(suppliers)
  } catch (error) {
    console.error(error)
    res.status(500).json({ message: "Server error" })
  }
}
// getSuppliers(req, res): Fetches a sorted list of all registered suppliers, typically for populating dropdowns or filters.


const reserveInventory = async (req, res) => {
  try {
    const { id } = req.params
    const { quantity, action } = req.body

    // Validation
    if (!quantity || !action) {
      return res.status(400).json({
        message: "Missing required fields: quantity and action are required",
      })
    }

    if (!["reserve", "unreserve"].includes(action)) {
      return res.status(400).json({
        message: "Action must be either 'reserve' or 'unreserve'",
      })
    }

    const quantityNum = Number.parseInt(quantity)
    if (isNaN(quantityNum) || quantityNum <= 0) {
      return res.status(400).json({
        message: "Quantity must be a positive number greater than 0",
      })
    }

    const item = await Inventory.findById(id)
    if (!item) {
      return res.status(404).json({ message: "Inventory item not found" })
    }

    if (action === "reserve") {
      if (item.quantity < quantityNum) {
        return res.status(400).json({
          message: `Insufficient stock. Available: ${item.quantity}, Requested: ${quantityNum}`,
        })
      }
      item.quantity -= quantityNum
    } else {
      // unreserve
      item.quantity += quantityNum
    }

    item.updatedBy = req.user._id
    await item.save()

    await item.populate([
      { path: "category", select: "name" },
      { path: "supplier", select: "supplierName" },
      { path: "updatedBy", select: "name" },
    ])

    res.json({
      message: `Inventory ${action}d successfully`,
      item,
      action,
      quantity: quantityNum,
    })
  } catch (error) {
    console.error(`Error in reserveInventory:`, error)
    res.status(500).json({ message: "Server error", error: error.message })
  }
}
// reserveInventory(req, res): Adjusts the quantity of an inventory item based on a "reserve" or "unreserve" action.
//  It validates the quantity and action, checks for sufficient stock if reserving, and updates the item's quantity.



// const getItemHistory = async (req, res) => {
//   try {
//     const { id } = req.params

//     // First verify the inventory item exists
//     const inventoryItem = await Inventory.findById(id)
//     if (!inventoryItem) {
//       return res.status(404).json({ message: "Inventory item not found" })
//     }

//     // Find all bills that contain this inventory item
//     const Bill = require("../models/Bill")
//     // const SparePartsSale = require("../models/SparePartsSale")

//     const bills = await Bill.find({
//       "items.inventory": id,
//     })
//       .populate("customer", "name")
//       .sort({ createdAt: -1 })

//     // const sparePartsSales = await SparePartsSale.find({
//     //   "items.inventory": id,
//     // }).sort({ createdAt: -1 })

//     // Extract the history data
//     const history = []

//     // Add bill history
//     bills.forEach((bill) => {
//       bill.items.forEach((item) => {
//         if (item.inventory && item.inventory.toString() === id) {
//           history.push({
//             date: bill.createdAt,
//             type: "Bill",
//             referenceNumber: bill.billNumber,
//             customerName: bill.customer?.name || "Walk-in Customer",
//             quantity: item.quantity,
//             unitPrice: item.unitPrice,
//             totalPrice: item.totalPrice,
//           })
//         }
//       })
//     })

//     // Add spare parts sales history
//     // sparePartsSales.forEach((sale) => {
//     //   sale.items.forEach((item) => {
//     //     if (item.inventory && item.inventory.toString() === id) {
//     //       history.push({
//     //         date: sale.createdAt,
//     //         type: "Spare Parts Sale",
//     //         referenceNumber: sale.saleNumber,
//     //         customerName: sale.saleType === "shop" ? sale.shopName : sale.customer.name,
//     //         quantity: item.quantity,
//     //         unitPrice: item.unitPrice,
//     //         totalPrice: item.totalPrice,
//     //       })
//     //     }
//     //   })
//     // }) 

//     // Sort by date
//     history.sort((a, b) => new Date(b.date) - new Date(a.date))

//     res.json(history)
//   } catch (error) {
//     console.error("Error fetching item history:", error)
//     res.status(500).json({ message: "Server error" })
//   }
// }

const getItemHistory = async (req, res) => {
  try {
    const { id } = req.params

    // First verify the inventory item exists
    const inventoryItem = await Inventory.findById(id)
    if (!inventoryItem) {
      return res.status(404).json({ message: "Inventory item not found" })
    }

    // Find all bills that contain this inventory item
    const Bill = require("../models/Bill")

    const bills = await Bill.find({
      "items.inventory": id,
    })
      .populate("customer", "name")
      .sort({ createdAt: -1 }) // Sort by newest first

    // Extract the history data
    const history = []

    // Add bill history
    bills.forEach((bill) => {
      bill.items.forEach((item) => {
        if (item.inventory && item.inventory.toString() === id) {
          history.push({
            date: bill.createdAt,
            type: "Bill",
            referenceNumber: bill.billNumber,
            customerName: bill.customer?.name || "Walk-in Customer",
            quantity: item.quantity,
            unitPrice: item.unitPrice,
            totalPrice: item.totalPrice,
          })
        }
      })
    })

    // Sort by date (descending, newest first)
    history.sort((a, b) => new Date(b.date) - new Date(a.date))

    res.json(history)
  } catch (error) {
    console.error("Error fetching item history:", error)
    res.status(500).json({ message: "Server error" })
  }
}

// Verifying the item: Checks if the requested inventory item actually exists.
// Finding relevant bills: Queries the database for all Bill records that include the specified inventory item.
// Extracting history: For each found bill, it extracts relevant details like the bill date, bill number, customer name, and the quantity, unit price, and total price of the specific inventory item.
// Formatting and sorting: Organizes this extracted data into a clear history list, identifying each entry as a "Bill" transaction, and sorts them by date (newest first).
// Sending response: Returns the compiled history list to the client.



module.exports = {
  getAllInventory,
  createInventoryItem,
  updateInventoryItem,
  deleteInventoryItem,
  getLowStockItems,
  getCategories,
  getSuppliers,
  reserveInventory,
  getItemHistory,
  getInventoryByInvoiceNumber,
}
