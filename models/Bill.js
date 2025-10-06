// const mongoose = require("mongoose")
// const Counter = require('./Counter');
// const billItemSchema = new mongoose.Schema({
//   inventory: {
//     type: mongoose.Schema.Types.ObjectId,
//     ref: "Inventory",
//     required: true,
//   },
//   quantity: {
//     type: Number,
//     required: true,
//     min: 1,
//   },
//   unitPrice: {
//     type: Number,
//     required: true,
//     min: 0,
//   },
//   totalPrice: {
//     type: Number,
//     required: true,
//     min: 0,
//   },
// })

// const serviceSchema = new mongoose.Schema({
//   name: {
//     type: String,
//     required: true,
//   },
//   price: {
//     type: Number,
//     required: true,
//     min: 0,
//   },
//   vehicleType: {
//     type: String,
//     // enum: ["Small", "Medium", "Large", "Unknown"],
//     enum: ["Moped", "Bike"],
//     default: "Moped",
//     required: true,
//   },
// })

// const billSchema = new mongoose.Schema(
//   {
//     billNumber: {
//       type: String,
//       required: true,
//       unique: true,
//     },
//     customer: {
//       name: {
//         type: String,
//         required: true,
//       },
//       phone: {
//         type: String,
//         required: true,
//       },
//       email: {
        
//         type: String,
//       },
//       address: {
//         type: String,
//         required: false,
//       },
//     },
//       shopName: { 
//       type: String,
//       required: false, //
//       trim: true,
//     },
//     vehicle: {
//       type: {
//         type: String,
//         enum: ["Moped", "Bike"],
//         required: true,
//       },
//       brand: {
//         type: String,
//         required: true,
//       },
//       model: {
//         type: String,
//         required: false,
//       },
//       version: {
//         type: String,
//         required: false,
//       },
//       year: {
//         type: Number,
//         required: true,
//       },
//       registrationNumber: {
//         type: String,
//         required: true,
//       },
//       isPrefilledData: {
//         type: Boolean,
//         default: false,
//       },

//     },
//     services: [serviceSchema],
//     items: [billItemSchema],
//     labourCost: {
//       type: Number,
//       required: true,
//       min: 0,
//     },
//     subtotal: {
//       type: Number,
//       required: true,
//       min: 0,
//     },
//     discount: {
//       type: Number,
//       default: 0,
//       min: 0,
//     },
//     taxRate: {
//       type: Number,
//       default: 18,
//       min: 0,
//     },
//     taxAmount: {
//       type: Number,
//       required: true,
//       min: 0,
//     },
//     totalAmount: {
//       type: Number,
//       required: true,
//       min: 0,
//     },
//     status: {
//       type: String,
//       enum: ["Draft", "Paid"],
//       default: "Draft",
//     },
//     createdBy: {
//       type: mongoose.Schema.Types.ObjectId,
//       ref: "User",
//       required: true,
//     },
//     assignedLabour: {
//       type: mongoose.Schema.Types.ObjectId,
//       ref: "User",
//     },
//   },
//   {
//     timestamps: true,
//   },
// )
// billSchema.pre('save', async function (next) {
//   if (this.isNew) { // Only generate if it's a new document
//     try {
//       // This nested function gets the next sequence value atomically
//       const getNextSequenceValue = async (sequenceName) => {
//         const counter = await Counter.findByIdAndUpdate(
//           sequenceName,
//           { $inc: { sequence_value: 1 } },
//           { new: true, upsert: true } // upsert: true creates the counter document if it doesn't exist
//         );
//         return counter.sequence_value;
//       };

//       const sequence = await getNextSequenceValue('billNumber');
//       // Format your bill number (e.g., BILL-000001). padStart ensures leading zeros.
//       this.billNumber = `BILL-${String(sequence).padStart(6, '0')}`;
//       next();
//     } catch (error) {
//       // Pass any error (e.g., database connection issues) to the next middleware
//       next(error);
//     }
//   } else {
//     next(); // Not a new document, continue
//   }
// });
// module.exports = mongoose.model("Bill", billSchema)

// ----------------------------------------------------
// const mongoose = require("mongoose")
// const Counter = require("./Counter")

// const billItemSchema = new mongoose.Schema({
//   inventory: {
//     type: mongoose.Schema.Types.ObjectId,
//     ref: "Inventory",
//     required: true,
//   },
//   quantity: {
//     type: Number,
//     required: true,
//     min: 1,
//   },
//   unitPrice: {
//     type: Number,
//     required: true,
//     min: 0,
//   },
//   totalPrice: {
//     type: Number,
//     required: true,
//     min: 0,
//   },
// })

// const serviceSchema = new mongoose.Schema({
//   service: {
//     type: mongoose.Schema.Types.ObjectId,
//     ref: "Service",
//     required: true,
//   },
//   quantity: {
//     type: Number,
//     default: 1,
//     min: 1,
//   },
//   unitPrice: {
//     type: Number,
//     required: true,
//     min: 0,
//   },
//   totalPrice: {
//     type: Number,
//     required: true,
//     min: 0,
//   },
// })

// const billSchema = new mongoose.Schema(
//   {
//     billNumber: {
//       type: String,
//       required: true,
//       unique: true,
//     },
//     customer: {
//       name: {
//         type: String,
//         required: true,
//       },
//       phone: {
//         type: String,
//         required: true,
//       },
//       email: {
//         type: String,
//       },
//       address: {
//         type: String,
//         required: false,
//       },
//     },
//     shopName: {
//       type: String,
//       required: false,
//       trim: true,
//     },
//     vehicle: {
//       type: {
//         type: String,
//         enum: ["Moped", "Bike"],
//         required: true,
//       },
//       brand: {
//         type: String,
//         required: true,
//       },
//       model: {
//         type: String,
//         required: false,
//       },
//       version: {
//         type: String,
//         required: false,
//       },
//       year: {
//         type: Number,
//         required: true,
//       },
//       registrationNumber: {
//         type: String,
//         required: true,
//       },
//       isPrefilledData: {
//         type: Boolean,
//         default: false,
//       },
//     },
//     services: [serviceSchema],
//     items: [billItemSchema],
//     labourCost: {
//       type: Number,
//       required: true,
//       min: 0,
//     },
//     subtotal: {
//       type: Number,
//       required: true,
//       min: 0,
//     },
//     discount: {
//       type: Number,
//       default: 0,
//       min: 0,
//     },
//     taxRate: {
//       type: Number,
//       default: 18,
//       min: 0,
//     },
//     taxAmount: {
//       type: Number,
//       required: true,
//       min: 0,
//     },
//     totalAmount: {
//       type: Number,
//       required: true,
//       min: 0,
//     },
//     status: {
//       type: String,
//       enum: ["Draft", "Paid"],
//       default: "Draft",
//     },
//     createdBy: {
//       type: mongoose.Schema.Types.ObjectId,
//       ref: "User",
//       required: true,
//     },
//     assignedLabour: {
//       type: mongoose.Schema.Types.ObjectId,
//       ref: "User",
//     },
//   },
//   {
//     timestamps: true,
//   },
// )

// billSchema.pre("save", async function (next) {
//   if (this.isNew) {
//     try {
//       const getNextSequenceValue = async (sequenceName) => {
//         const counter = await Counter.findByIdAndUpdate(
//           sequenceName,
//           { $inc: { sequence_value: 1 } },
//           { new: true, upsert: true },
//         )
//         return counter.sequence_value
//       }

//       const sequence = await getNextSequenceValue("billNumber")
//       this.billNumber = `BILL-${String(sequence).padStart(6, "0")}`
//       next()
//     } catch (error) {
//       next(error)
//     }
//   } else {
//     next()
//   }
// })

// module.exports = mongoose.model("Bill", billSchema)
// -----------------------------------------
const mongoose = require("mongoose")
const Counter = require("./Counter")

const billItemSchema = new mongoose.Schema({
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
})

const serviceSchema = new mongoose.Schema({
  name: {
    type: String,
    required: true,
  },
  price: {
    type: Number,
    required: true,
    min: 0,
  },
  vehicleType: {
    type: String,
    enum: ["Moped", "Bike"],
    default: "Moped",
    required: true,
  },
  quantity: {
    type: Number,
    default: 1,
    min: 1,
  },
})

const billSchema = new mongoose.Schema(
  {
    billNumber: {
      type: String,
      required: true,
      unique: true,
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
        required: false,
      },
    },
    shopName: {
      type: String,
      required: false,
      trim: true,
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
        required: false,
      },
      version: {
        type: String,
        required: false,
      },
      year: {
        type: Number,
        required: true,
      },
      registrationNumber: {
        type: String,
        required: true,
      },
      isPrefilledData: {
        type: Boolean,
        default: false,
      },
    },
    services: [serviceSchema],
    items: [billItemSchema],
    labourCost: {
      type: Number,
      required: true,
      min: 0,
    },
    subtotal: {
      type: Number,
      required: true,
      min: 0,
    },
    discount: {
      type: Number,
      default: 0,
      min: 0,
    },
    taxRate: {
      type: Number,
      default: 18,
      min: 0,
    },
    taxAmount: {
      type: Number,
      required: true,
      min: 0,
    },
    totalAmount: {
      type: Number,
      required: true,
      min: 0,
    },
    status: {
      type: String,
      enum: ["Pending", "Draft", "Completed", "Paid", "Cancelled"],
      default: "Draft",
    },
    createdBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
    },
    assignedLabour: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
    },
  },
  {
    timestamps: true,
  },
)

billSchema.pre("save", async function (next) {
  if (this.isNew) {
    try {
      const getNextSequenceValue = async (sequenceName) => {
        const counter = await Counter.findByIdAndUpdate(
          sequenceName,
          { $inc: { sequence_value: 1 } },
          { new: true, upsert: true },
        )
        return counter.sequence_value
      }

      const sequence = await getNextSequenceValue("billNumber")
      this.billNumber = `BILL-${String(sequence).padStart(6, "0")}`
      next()
    } catch (error) {
      next(error)
    }
  } else {
    next()
  }
})

module.exports = mongoose.model("Bill", billSchema)

