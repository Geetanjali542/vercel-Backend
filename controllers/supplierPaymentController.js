const SupplierPayment = require("../models/SupplierPayment")
const Supplier = require("../models/Supplier")
const User = require("../models/User")
const { validationResult } = require("express-validator")
const fs = require('fs');

const getSupplierPaymentHistory = async (req, res) => {
  try {
    const { supplierId } = req.params
    const { search, startDate, endDate, status } = req.query

    const query = { supplierId }

    // Add search filter for order number or invoice number
    if (search && search.trim()) {
      query.$or = [
        // { orderNumber: { $regex: search.trim(), $options: "i" } },
        { invoiceNumber: { $regex: search.trim(), $options: "i" } },
        { description: { $regex: search.trim(), $options: "i" } },
      ]
    }

    // Add order number filter
    // if (orderNumber && orderNumber.trim()) {
    //   query.orderNumber = { $regex: orderNumber.trim(), $options: "i" }
    // }

    // Add status filter
    if (status && status !== "all") {
      query.paymentStatus = status
    }

    // Add date filters
    if (startDate || endDate) {
      query.paymentDate = {}
      if (startDate) {
        query.paymentDate.$gte = new Date(startDate)
      }
      if (endDate) {
        const endOfDay = new Date(endDate)
        endOfDay.setHours(23, 59, 59, 999)
        query.paymentDate.$lte = endOfDay
      }
    }

    const payments = await SupplierPayment.find(query)
      .populate("supplierId", "supplierName")
      .populate("userId", "name email")
      .populate("createdBy", "name")
      .sort({ paymentDate: -1 })

    // Calculate statistics
    const totalAmount = payments.reduce((sum, payment) => sum + payment.amount, 0)
    const statusCounts = payments.reduce((acc, payment) => {
      acc[payment.paymentStatus] = (acc[payment.paymentStatus] || 0) + 1
      return acc
    }, {})

    res.json({
      payments,
      statistics: {
        totalPayments: payments.length,
        totalAmount,
        statusCounts,
      },
    })
  } catch (error) {
    console.error(error)
    res.status(500).json({ message: "Server error" })
  }
}
const createSupplierPayment = async (req, res) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      // If validation fails, and a file was uploaded, delete the uploaded file
      if (req.file) {
          fs.unlink(req.file.path, (err) => {
              if (err) console.error('Error deleting uploaded file after validation failure:', err);
          });
      }
      return res.status(400).json({ errors: errors.array() });
    }

    const { supplierId, userId, invoiceNumber, paymentDate, amount, bankName, accountNumber, ifscCode, paymentMethod, paymentStatus, description } = req.body;

    let attachments = [];
    if (req.file) { // Check if a file was uploaded via Multer
        attachments.push({
            filename: req.file.filename, // This is the unique name Multer gave the file
            originalName: req.file.originalname, // The original name of the file
            path: req.file.path, // The full path where Multer saved the file on the server
            url: `/uploads/supplier_payments/${req.file.filename}`

            
        });
    }

    const newPayment = new SupplierPayment({
      supplierId,
      userId,
      invoiceNumber,
      paymentDate,
      amount,
      bankName,
      accountNumber,
      ifscCode,
      paymentMethod,
      paymentStatus,
      description,
      attachments: attachments, // Save file info to the database
      createdBy: req.user._id, // Assuming you set req.user in auth middleware
    });

    await newPayment.save();

    res.status(201).json({
      message: "Payment record created successfully",
      payment: newPayment,
    });
  } catch (error) {
    console.error(error);
    // Handle Multer file filter errors specifically
    if (error.message && error.message.includes('Only .')) {
        return res.status(400).json({ message: error.message });
    }
    res.status(500).json({ message: "Server error" });
  }
};
const updateSupplierPayment = async (req, res) => {
  try {
    const { id } = req.params;
    // Line 4: Destructure req.body and req.file (added by Multer)
    const { body, file } = req; 

    // Line 7: Initialize updateFields with all data from req.body
    const updateFields = { ...body };

    // Line 10: Check if a new file was uploaded
    if (file) {
      // Line 12: If a new file exists, prepare its metadata
      const newAttachment = {
        filename: file.filename,
        originalName: file.originalname,
        mimetype: file.mimetype,
        size: file.size,
        uploadDate: new Date(),
        url: `/uploads/supplier_payments/${file.filename}`

      };
      // Line 19: Replace existing attachments with the new one
      updateFields.attachments = [newAttachment];

    } else if (body.attachments === '') {
      // Line 25: If frontend explicitly sends an empty string for attachments (e.g., to clear it)
      updateFields.attachments = [];
    }

    const payment = await SupplierPayment.findByIdAndUpdate(id, updateFields, {
      new: true,
      runValidators: true,
    })
      .populate("supplierId", "supplierName")
      .populate("userId", "name email")
      .populate("createdBy", "name");

    if (!payment) {
      return res.status(404).json({ message: "Payment record not found" });
    }

    res.json({
      message: "Payment record updated successfully",
      payment,
    });
  } catch (error) {
    console.error(error);
    // Line 47: Handle Multer file filter errors specifically
    if (error.message && error.message.includes('Only .')) {
        // If a file was uploaded but failed validation, delete it
        if (req.file) {
            fs.unlink(req.file.path, (err) => {
                if (err) console.error('Error deleting uploaded file after validation failure:', err);
            });
        }
        return res.status(400).json({ message: error.message });
    }
    res.status(500).json({ message: "Server error" });
  }
};
const deleteSupplierPayment = async (req, res) => {
  try {
    const { id } = req.params

    const payment = await SupplierPayment.findByIdAndDelete(id)
    if (!payment) {
      return res.status(404).json({ message: "Payment record not found" })
    }

    res.json({ message: "Payment record deleted successfully" })
  } catch (error) {
    console.error(error)
    res.status(500).json({ message: "Server error" })
  }
}
const getAllUsers = async (req, res) => {
  try {
    const users = await User.find({ isActive: true }, "name email _id").sort({ name: 1 })

    res.json(users)
  } catch (error) {
    console.error(error)
    res.status(500).json({ message: "Server error" })
  }
}
module.exports = {
  getSupplierPaymentHistory,
  createSupplierPayment,
  updateSupplierPayment,
  deleteSupplierPayment,
  getAllUsers,
}
