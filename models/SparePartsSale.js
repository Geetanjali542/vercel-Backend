const mongoose = require("mongoose")
const sparePartsSaleItemSchema = new mongoose.Schema({
  inventory: {
    type: mongoose.Schema.Types.ObjectId,
    ref: "Inventory",
    required: true,
  },
  quantity: {
    type: Number,
    required: true,
    min: 1,
  },
  unitPrice: {
    type: Number,
    required: true,
    min: 0,
  },
  totalPrice: {
    type: Number,
    required: true,
    min: 0,
  },
  priceType: {
    type: String,
    enum: ["customer", "shop"],
    required: true,
  },
})

const sparePartsSaleSchema = new mongoose.Schema(
  {
        saleNumber: {
      type: String,
      required: true,
      unique: true,
      default: function() {
        const timestamp = Date.now()
        return `SP-${timestamp}`
      }
    },
    saleType: {
      type: String,
      enum: ["customer", "shop"],
      required: true,
    },
    customer: {
      name: {
        type: String,
        required: true,
      },
      phone: {
        type: String,
        required: true,
      },
      email: {
        type: String,
      },
      address: {
        type: String,
      },
    },
    vehicle: {
      type: {
        type: String,
        enum: ["Moped", "Bike"],
        required: true,
      },
      brand: {
        type: String,
        required: true,
      },
      model: {
        type: String,
      },
      version: {
        type: String,
      },
      registrationNumber: {
        type: String,
      },
    },
    shopName: {
      type: String,
      required: function () {
        return this.saleType === "shop"
      },
    },
    items: [sparePartsSaleItemSchema],
    totalAmount: {
      type: Number,
      required: true,
      min: 0,
    },
    paymentMethod: {
      type: String,
      enum: ["UPI", "CASH"],
      required: true,
    },
    purchaseDate: {
      type: Date,
      default: Date.now,
    },
    createdBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
    },
  },
  {
    timestamps: true,
  },
)
sparePartsSaleSchema.pre("save", async function (next) {
  if (!this.saleNumber || this.saleNumber.startsWith('SP-') && this.saleNumber.length > 15) {
    try {
      const date = new Date()
      const year = date.getFullYear()
      const month = String(date.getMonth() + 1).padStart(2, "0")
      const day = String(date.getDate()).padStart(2, "0")
      const datePrefix = `${year}${month}${day}`
            const todayStart = new Date(date.getFullYear(), date.getMonth(), date.getDate())
      const todayEnd = new Date(todayStart.getTime() + 24 * 60 * 60 * 1000)
      const lastSale = await this.constructor.findOne({
        saleNumber: { $regex: `^SP-${datePrefix}-` },
        createdAt: { $gte: todayStart, $lt: todayEnd }
      }).sort({ saleNumber: -1 })
      let sequentialNumber = 1
      if (lastSale) {
        const lastNumber = parseInt(lastSale.saleNumber.split('-')[2])
        sequentialNumber = lastNumber + 1
      }
      this.saleNumber = `SP-${datePrefix}-${String(sequentialNumber).padStart(4, "0")}`
    } catch (error) {
      console.error("Error generating sale number:", error)
    }
  }
  next()
})
module.exports = mongoose.model("SparePartsSale", sparePartsSaleSchema)
