const mongoose = require("mongoose")

const supplierSchema = new mongoose.Schema(
  {
    supplierName: {
      type: String,
      required: true,
      trim: true,
    },
    contactPerson: {
      type: String,
      required: true,
      trim: true,
    },
    contactEmail: {
      type: String,
      required: false,
      trim: true,
      lowercase: true,
    },
    contactPhone: {
      type: String,
      required: true,
      trim: true,
    },
    addressLine1: {
      type: String,
      required: false,
      trim: true,
    },
    city: {
      type: String,
      required: true,
      trim: true,
    },
    state: {
      type: String,
      required: true,
      trim: true,
    },
    postalCode: {
      type: String,
      required: true,
      trim: true,
    },
    country: {
      type: String,
      required: true,
      trim: true,
      default: "India",
    },
    
    gstNumber: {
      type: String,
      required: false,
      trim: true,
      // validate: {
      //   validator: (v) => /^[0-9]{2}[A-Z]{5}[0-9]{4}[A-Z]{1}[1-9A-Z]{1}Z[0-9A-Z]{1}$/.test(v),
      //   message: "GST Number must be in valid format (15 characters)",
      // },
    },
    pan: {
      type: String,
      trim: true,
      // validate: {
      //   validator: (v) => !v || /^[A-Z]{5}[0-9]{4}[A-Z]{1}$/.test(v),
      //   message: "PAN must be in valid format (10 characters)",
      // },
    },
    paymentTerms: {
      type: String,
      required: true,
      trim: true,
    },
    bankName: {
      type: String,
      trim: true,
    },
    bankAccountNo: {
      type: String,
      trim: true,
    },
    ifscCode: {
      type: String,
      trim: true,
      validate: {
        validator: (v) => !v || /^[A-Z]{4}0[A-Z0-9]{6}$/.test(v),
        message: "IFSC Code must be in valid format (11 characters)",
      },
    },
    defaultCurrency: {
      type: String,
      trim: true,
      default: "INR",
    },
    isActive: {
      type: Boolean,
      default: true,
    },
    createdDate: {
      type: Date,
      default: Date.now,
    },
    lastModifiedDate: {
      type: Date,
      default: Date.now,
    },
  },
  {
    timestamps: true,
  },
)

// Update lastModifiedDate before saving
supplierSchema.pre("save", function (next) {
  this.lastModifiedDate = new Date()
  next()
})

module.exports = mongoose.model("Supplier", supplierSchema)
