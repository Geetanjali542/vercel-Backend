const mongoose = require("mongoose")
const inventorySchema = new mongoose.Schema(
  {
    name: {
      type: String,
      required: true,
      trim: true,
    },
    sku: {
      type: String,
      unique: true,
      trim: true,
      sparse: true, 
    },
    invoiceNumber: {
      type: String,
      trim: true,
      index: true,
      required: true, 
    },
    description: {
      type: String,
      trim: true,
    },
    company: {
      type: String,
      trim: true,
    },
    category: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Category",
      required: true,
    },
    costPrice: {
      type: Number,
      required: true,
      min: 0,
    },
    mrp: {
      type: Number,
      required: true,
      min: 0,
    },
    sellingPriceToCustomer: {
      type: Number,
      required: true,
      min: 0,
    },
    sellingPriceToShop: {
      type: Number,
      required: true,
      min: 0,
    },
    quantity: {
      type: Number,
      required: true,
      min: 0,
    },
    minStockLevel: {
      type: Number,
      default: 2,
    },
    maxStockLevel: {
      type: Number,
      min: 0,
    },
    unit: {
      type: String,
      required: true,
      enum: ["piece", "liter", "kg", "meter", "set"],
    },
    status: {
      type: String,
      enum: ["In Stock", "Low Stock", "Out of Stock", "Over Stock"],
      default: "In Stock",
    },
    supplier: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Supplier",
    },
    location: {
      type: String,
      trim: true,
    },
    compatibleVehicles: [
      {
        type: String,
      },
    ],
    dateAdded: {
      type: Date,
      default: Date.now,
    },
    lastUpdated: {
      type: Date,
      default: Date.now,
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
inventorySchema.pre("save", function (next) {
  if (!this.sku) {
    const prefix = this.name.substring(0, 3).toUpperCase()
    const random = Math.floor(Math.random() * 10000)
      .toString()
      .padStart(4, "0")
    this.sku = `${prefix}-${random}`
  }
  if (this.quantity == 0) {
    this.status = "Out of Stock"
  } else if (this.quantity <= this.minStockLevel) {
    this.status = "Low Stock"

  } else if(this.maxStockLevel && this.quantity > this.maxStockLevel){
    this.status = "Over Stock"
  }
  else {
    this.status = "In Stock"
  }
  this.lastUpdated = new Date()
  next()
})
inventorySchema.virtual("customerProfitMargin").get(function () {
  if (this.costPrice && this.sellingPriceToCustomer) {
    return (((this.sellingPriceToCustomer - this.costPrice) / this.costPrice) * 100).toFixed(2)
  }
  return 0
})
inventorySchema.virtual("shopProfitMargin").get(function () {
  if (this.costPrice && this.sellingPriceToShop) {
    return (((this.sellingPriceToShop - this.costPrice) / this.costPrice) * 100).toFixed(2)
  }
  return 0
})
inventorySchema.virtual("customerProfitAmount").get(function () {
  if (this.costPrice && this.sellingPriceToCustomer) {
    return (this.sellingPriceToCustomer - this.costPrice).toFixed(2)
  }
  return 0
})
inventorySchema.virtual("shopProfitAmount").get(function () {
  if (this.costPrice && this.sellingPriceToShop) {
    return (this.sellingPriceToShop - this.costPrice).toFixed(2)
  }
  return 0
})
inventorySchema.virtual("customerDiscountFromMrp").get(function () {
  if (this.mrp && this.sellingPriceToCustomer) {
    return (((this.mrp - this.sellingPriceToCustomer) / this.mrp) * 100).toFixed(2)
  }
  return 0
})
inventorySchema.virtual("shopDiscountFromMrp").get(function () {
  if (this.mrp && this.sellingPriceToShop) {
    return (((this.mrp - this.sellingPriceToShop) / this.mrp) * 100).toFixed(2)
  }
  return 0
})
module.exports = mongoose.model("Inventory", inventorySchema)