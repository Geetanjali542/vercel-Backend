const PurchaseOrder = require("../models/PurchaseOrder")
const Part = require("../models/Part")
const Transaction = require("../models/Transaction")
const { validationResult } = require("express-validator")

const getAllPurchaseOrders = async (req, res) => {
  try {
    const { page = 1, limit = 10, status } = req.query

    const query = {}
    if (status) query.status = status

    const purchaseOrders = await PurchaseOrder.find(query)
      .populate("supplier", "name contactPerson")
      .populate("items.part", "name sku")
      .populate("createdBy", "name")
      .sort({ createdAt: -1 })
      .limit(limit * 1)
      .skip((page - 1) * limit)

    const total = await PurchaseOrder.countDocuments(query)

    res.json({
      purchaseOrders,
      totalPages: Math.ceil(total / limit),
      currentPage: page,
      total,
    })
  } catch (error) {
    console.error(error)
    res.status(500).json({ message: "Server error" })
  }
}

const createPurchaseOrder = async (req, res) => {
  try {
    const errors = validationResult(req)
    if (!errors.isEmpty()) {
      return res.status(400).json({ errors: errors.array() })
    }

    // Generate PO number
    const date = new Date()
    const year = date.getFullYear()
    const month = String(date.getMonth() + 1).padStart(2, "0")
    const day = String(date.getDate()).padStart(2, "0")
    const random = Math.floor(Math.random() * 1000)
      .toString()
      .padStart(3, "0")
    const poNumber = `PO-${year}${month}${day}-${random}`

    const purchaseOrder = new PurchaseOrder({
      ...req.body,
      poNumber,
      createdBy: req.user._id,
    })

    await purchaseOrder.save()
    await purchaseOrder.populate([
      { path: "supplier", select: "name contactPerson" },
      { path: "items.part", select: "name sku" },
      { path: "createdBy", select: "name" },
    ])

    res.status(201).json({
      message: "Purchase Order created successfully",
      purchaseOrder,
    })
  } catch (error) {
    console.error(error)
    res.status(500).json({ message: "Server error" })
  }
}

const updatePurchaseOrderStatus = async (req, res) => {
  try {
    const { id } = req.params
    const { status } = req.body

    const purchaseOrder = await PurchaseOrder.findByIdAndUpdate(id, { status }, { new: true }).populate([
      { path: "supplier", select: "name contactPerson" },
      { path: "items.part", select: "name sku" },
      { path: "createdBy", select: "name" },
    ])

    if (!purchaseOrder) {
      return res.status(404).json({ message: "Purchase Order not found" })
    }

    res.json({
      message: "Purchase Order status updated successfully",
      purchaseOrder,
    })
  } catch (error) {
    console.error(error)
    res.status(500).json({ message: "Server error" })
  }
}

const receivePurchaseOrder = async (req, res) => {
  try {
    const { id } = req.params
    const { receivedItems } = req.body

    const purchaseOrder = await PurchaseOrder.findById(id)
    if (!purchaseOrder) {
      return res.status(404).json({ message: "Purchase Order not found" })
    }

    // Update received quantities and stock
    for (const receivedItem of receivedItems) {
      const poItem = purchaseOrder.items.id(receivedItem.itemId)
      if (poItem) {
        poItem.receivedQuantity += receivedItem.quantity

        // Update part stock
        const part = await Part.findById(poItem.part)
        if (part) {
          part.currentStock += receivedItem.quantity
          await part.save()

          // Create transaction record
          const transaction = new Transaction({
            part: part._id,
            transactionType: "IN",
            quantity: receivedItem.quantity,
            reference: purchaseOrder.poNumber,
            user: req.user._id,
            unitPrice: poItem.unitPriceAtOrder,
            totalValue: receivedItem.quantity * poItem.unitPriceAtOrder,
          })
          await transaction.save()
        }
      }
    }

    // Update PO status
    const allItemsReceived = purchaseOrder.items.every((item) => item.receivedQuantity >= item.orderedQuantity)
    const someItemsReceived = purchaseOrder.items.some((item) => item.receivedQuantity > 0)

    if (allItemsReceived) {
      purchaseOrder.status = "RECEIVED_FULL"
    } else if (someItemsReceived) {
      purchaseOrder.status = "RECEIVED_PARTIAL"
    }

    await purchaseOrder.save()
    await purchaseOrder.populate([
      { path: "supplier", select: "name contactPerson" },
      { path: "items.part", select: "name sku" },
      { path: "createdBy", select: "name" },
    ])

    res.json({
      message: "Purchase Order received successfully",
      purchaseOrder,
    })
  } catch (error) {
    console.error(error)
    res.status(500).json({ message: "Server error" })
  }
}

module.exports = {
  getAllPurchaseOrders,
  createPurchaseOrder,
  updatePurchaseOrderStatus,
  receivePurchaseOrder,
}
