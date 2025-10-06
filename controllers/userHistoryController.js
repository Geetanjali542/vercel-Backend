const Payment = require("../models/Payment")
const Task = require("../models/Task")
const User = require("../models/User")

// Get user task history
const getUserTaskHistory = async (req, res) => {
  try {
    const { userId } = req.params
    const { search, status, priority, startDate, endDate } = req.query

    // Check if user exists
    const user = await User.findById(userId)
    if (!user) {
      return res.status(404).json({ message: "User not found" })
    }

    // Role-based access control
    if (req.user.role === "Labour" && req.user.id !== userId) {
      return res.status(403).json({ message: "Access denied. You can only view your own task history." })
    }

    const query = { assignedTo: userId }

    // Add search filter
    if (search && search.trim()) {
      query.$or = [
        { title: { $regex: search.trim(), $options: "i" } },
        { description: { $regex: search.trim(), $options: "i" } },
        { customerName: { $regex: search.trim(), $options: "i" } },
        { vehicleNumber: { $regex: search.trim(), $options: "i" } },
        { vehicleModel: { $regex: search.trim(), $options: "i" } },
      ]
    }

    // Add status filter
    if (status && status !== "all") {
      query.status = status
    }

    // Add priority filter
    if (priority && priority !== "all") {
      query.priority = priority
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

    const tasks = await Task.find(query)
      .populate("assignedBy", "name")
      .populate("assignedTo", "name")
      .sort({ createdAt: -1 })

    // Calculate statistics
    const totalTasks = tasks.length
    const statusCounts = tasks.reduce((acc, task) => {
      acc[task.status] = (acc[task.status] || 0) + 1
      return acc
    }, {})

    const priorityCounts = tasks.reduce((acc, task) => {
      acc[task.priority] = (acc[task.priority] || 0) + 1
      return acc
    }, {})

    res.json({
      success: true,
      tasks,
      statistics: {
        totalTasks,
        statusCounts,
        priorityCounts,
      },
    })
  } catch (error) {
    console.error(error)
    res.status(500).json({ message: "Server error" })
  }
}

const getUserPaymentHistory = async (req, res) => {
  try {
    const { userId } = req.params
    const { startDate, endDate, status, year } = req.query // Add year to destructuring

    console.log(`[DEBUG] Attempting to fetch payment history for userId: ${userId}`)
    console.log(
      `[DEBUG] Query parameters - startDate: ${startDate}, endDate: ${endDate}, status: ${status}, year: ${year}`,
    )
    console.log(`[DEBUG] User role from token: ${req.user.role}`)

    // Only SuperAdmin and Admin can view payment history
    if (!["SuperAdmin", "Admin"].includes(req.user.role)) {
      console.warn(`[WARN] Access denied for user role: ${req.user.role} to view userId: ${userId}'s payments.`)
      return res.status(403).json({ message: "Access denied. Insufficient permissions." })
    }

    // Check if user exists
    const user = await User.findById(userId)
    if (!user) {
      console.warn(`[WARN] User not found for userId: ${userId}`)
      return res.status(404).json({ message: "User not found" })
    }
    console.log(`[DEBUG] User found: ${user.name}`)

    // Fixed query to use 'user' field instead of 'userId'
    const query = { user: userId }
    console.log(`[DEBUG] Initial MongoDB query: ${JSON.stringify(query)}`)

    // Add status filter
    if (status && status !== "all" && status !== "") {
      query.status = status
      console.log(`[DEBUG] Query after status filter: ${JSON.stringify(query)}`)
    }

    // Add year filter - NEW LOGIC
    if (year && year !== "") {
      query.year = Number.parseInt(year)
      console.log(`[DEBUG] Query after year filter: ${JSON.stringify(query)}`)
    }

    // Add date filters
    if (startDate || endDate) {
      query.paymentDate = {}
      if (startDate) {
        query.paymentDate.$gte = new Date(startDate)
        console.log(`[DEBUG] Start date for query: ${query.paymentDate.$gte}`)
      }
      if (endDate) {
        const endOfDay = new Date(endDate)
        endOfDay.setHours(23, 59, 59, 999)
        query.paymentDate.$lte = endOfDay
        console.log(`[DEBUG] End date for query: ${query.paymentDate.$lte}`)
      }
      console.log(`[DEBUG] Query after date filters: ${JSON.stringify(query)}`)
    }

    console.log(`[DEBUG] Final MongoDB query to execute: ${JSON.stringify(query)}`)

    const payments = await Payment.find(query)
      .populate("user", "name email")
      .populate("processedBy", "name")
      .sort({ paymentDate: -1 })

    console.log(`[DEBUG] Found ${payments.length} payments for userId: ${userId}`)

    // Calculate statistics
    const totalAmount = payments.reduce((sum, payment) => {
      const amount = payment.netAmount || payment.baseAmount || 0
      if (typeof amount !== "number") {
        console.warn(
          `[WARN] Non-numeric amount encountered for payment ID ${payment._id}: ${amount}. Defaulting to 0 for sum calculation.`,
        )
        return sum
      }
      return sum + amount
    }, 0)
    console.log(`[DEBUG] Calculated totalAmount: ${totalAmount}`)

    const statusCounts = payments.reduce((acc, payment) => {
      acc[payment.status] = (acc[payment.status] || 0) + 1
      return acc
    }, {})
    console.log(`[DEBUG] Calculated statusCounts: ${JSON.stringify(statusCounts)}`)

    res.json({
      success: true,
      payments,
      statistics: {
        totalPayments: payments.length,
        totalAmount,
        statusCounts,
      },
    })
    console.log(`[DEBUG] Successfully sent payment history response for userId: ${userId}`)
  } catch (error) {
    console.error("[ERROR] An error occurred in getUserPaymentHistory:", error)
    res.status(500).json({ message: "Server error", details: error.message })
  }
}

const createPayment = async (req, res) => {
  try {
    const { userId } = req.params;
    const {
      month,
      year,
      baseAmount,
      bonus = 0,
      deductions = 0,
      advancePaymentDone = 0,
      paymentMethod = "Cash",
      status = "Pending",
      notes,
      tasksCompleted = 0,
    } = req.body;

    // Only SuperAdmin and Admin can create payment records
    if (req.user.role === "Labour") {
      return res.status(403).json({
        success: false,
        message: "Access denied. Only Admin and SuperAdmin can create payment records.",
      });
    }

    // Verify user exists
    const user = await User.findById(userId);
    if (!user) {
      return res.status(404).json({
        success: false,
        message: "User not found",
      });
    }

    // Check if payment already exists for this month/year
    const existingPayment = await Payment.findOne({
      user: userId,
      month: Number.parseInt(month),
      year: Number.parseInt(year),
    });

    if (existingPayment) {
      return res.status(400).json({
        success: false,
        message: `Payment record already exists for ${month}/${year}`,
      });
    }

    // REMOVE THIS LINE: const netAmount = Number.parseFloat(baseAmount) + Number.parseFloat(bonus) - Number.parseFloat(deductions)

    const newPayment = new Payment({
      user: userId,
      month: Number.parseInt(month),
      year: Number.parseInt(year),
      baseAmount: Number.parseFloat(baseAmount),
      bonus: Number.parseFloat(bonus),
      deductions: Number.parseFloat(deductions),
      advancePaymentDone: Number.parseFloat(advancePaymentDone),
      // REMOVE OR COMMENT OUT THIS LINE: netAmount: netAmount, // This will be calculated in pre-save hook
      // remainingPaymentLeft is also calculated in the pre-save hook, so no need to set it here either.
      paymentMethod,
      status,
      notes,
      tasksCompleted: Number.parseInt(tasksCompleted),
      processedBy: req.user.id,
      paymentDate: status === "Paid" ? new Date() : null,
    });

    await newPayment.save();

    // Populate user details
    await newPayment.populate("user", "name email");

    res.status(201).json({
      success: true,
      message: "Payment record created successfully",
      data: newPayment,
    });
  } catch (error) {
    console.error("Error creating payment record:", error);
    res.status(500).json({
      success: false,
      message: "Error creating payment record",
      error: error.message,
    });
  }
};

const updatePayment = async (req, res) => {
  try {
    const { paymentId } = req.params;
    const updateData = req.body;

    if (req.user.role === "Labour") {
      return res.status(403).json({
        success: false,
        message: "Access denied. Only Admin and SuperAdmin can update payment records.",
      });
    }

    const payment = await Payment.findById(paymentId);
    if (!payment) {
      return res.status(404).json({
        success: false,
        message: "Payment record not found",
      });
    }

    Object.keys(updateData).forEach((key) => {
      if (updateData[key] !== undefined && key !== "_id" && key !== "user" && key !== "netAmount" && key !== "remainingPaymentLeft") {
        payment[key] = updateData[key];
      }
    });

   

    if (updateData.status === "Paid" && payment.status !== "Paid") {
      payment.paymentDate = new Date();
     
      payment.processedBy = req.user.id; // Added this based on your comment and common practice
    }

    await payment.save(); // The pre("save") hook will be triggered here, recalculating netAmount and remainingPaymentLeft

    // It's good practice to populate fields before sending the response if the frontend needs them
    await payment.populate("user", "name email");
    // If 'processedBy' field exists and you want to populate it:
    await payment.populate("processedBy", "name"); // Assuming 'name' is a field in your User model

    res.json({
      success: true,
      message: "Payment record updated successfully",
      data: payment,
    });
  } catch (error) {
    console.error("Error updating payment record:", error);

    // Handle Mongoose validation errors
    if (error.name === "ValidationError") {
      const errors = Object.keys(error.errors).map((key) => ({
        path: key,
        message: error.errors[key].message,
      }));
      return res.status(400).json({
        success: false,
        message: "Validation failed during payment update",
        errors: errors,
      });
    }

    // Handle MongoDB duplicate key errors (e.g., if month/year/user unique index is violated)
    if (error.code === 11000) {
      return res.status(409).json({
        success: false,
        message: "A payment record for this user, month, and year already exists.",
        error: error.message,
      });
    }

    // Generic internal server error for unhandled exceptions
    res.status(500).json({
      success: false,
      message: "Error updating payment record",
      error: error.message,
    });
  }
};
// Updates an existing payment record. Access is limited to "SuperAdmin" and "Admin". It finds the payment by ID, applies provided updates (excluding immutable fields), recalculates relevant amounts via a pre-save hook, and sets the paymentDate and processedBy if the status changes to "Paid".


// Delete payment record
const deletePayment = async (req, res) => {
  try {
    const { paymentId } = req.params

    // Only SuperAdmin can delete payment records
    if (req.user.role !== "SuperAdmin" && req.user.role !== "Admin") {
      return res.status(403).json({
        success: false,
        message: "Access denied. Only SuperAdmin can delete payment records.",
      })
    }

    const payment = await Payment.findById(paymentId)
    if (!payment) {
      return res.status(404).json({
        success: false,
        message: "Payment record not found",
      })
    }

    await Payment.findByIdAndDelete(paymentId)

    res.json({
      success: true,
      message: "Payment record deleted successfully",
    })
  } catch (error) {
    console.error("Error deleting payment record:", error)
    res.status(500).json({
      success: false,
      message: "Error deleting payment record",
      error: error.message,
    })
  }
}
// Deletes a specific payment record. This action is restricted to "SuperAdmin" and "Admin" roles.



// Get user statistics
const getUserStats = async (req, res) => {
  try {
    const { userId } = req.params

    // Only SuperAdmin and Admin can view user stats
    // Labour users can only view their own stats
    if (req.user.role === "Labour" && req.user.id !== userId) {
      return res.status(403).json({
        success: false,
        message: "Access denied. You can only view your own statistics.",
      })
    }

    // Verify user exists
    const user = await User.findById(userId)
    if (!user) {
      return res.status(404).json({
        success: false,
        message: "User not found",
      })
    }

    // Get task statistics
    const taskStats = await Task.aggregate([
      { $match: { assignedTo: user._id } },
      {
        $group: {
          _id: null,
          totalTasks: { $sum: 1 },
          completedTasks: {
            $sum: { $cond: [{ $eq: ["$status", "Completed"] }, 1, 0] },
          },
          pendingTasks: {
            $sum: { $cond: [{ $eq: ["$status", "Pending"] }, 1, 0] },
          },
          inProgressTasks: {
            $sum: { $cond: [{ $eq: ["$status", "In Progress"] }, 1, 0] },
          },
          onHoldTasks: {
            $sum: { $cond: [{ $eq: ["$status", "On Hold"] }, 1, 0] },
          },
        },
      },
    ])

    // Get payment statistics
    const paymentStats = await Payment.aggregate([
      { $match: { user: user._id } },
      {
        $group: {
          _id: null,
          totalPayments: { $sum: 1 },
          totalEarnings: { $sum: "$netAmount" },
          avgMonthlyPay: { $avg: "$netAmount" },
          totalTasks: { $sum: "$tasksCompleted" },
          paidPayments: {
            $sum: { $cond: [{ $eq: ["$status", "Paid"] }, 1, 0] },
          },
          pendingPayments: {
            $sum: { $cond: [{ $eq: ["$status", "Pending"] }, 1, 0] },
          },
        },
      },
    ])

    // Get latest payment
    const latestPayment = await Payment.findOne({ user: userId })
      .sort({ year: -1, month: -1 })
      .select("paymentDate month year")

    const taskStatsData = taskStats[0] || {
      totalTasks: 0,
      completedTasks: 0,
      pendingTasks: 0,
      inProgressTasks: 0,
      onHoldTasks: 0,
    }

    const paymentStatsData = paymentStats[0] || {
      totalPayments: 0,
      totalEarnings: 0,
      avgMonthlyPay: 0,
      totalTasks: 0,
      paidPayments: 0,
      pendingPayments: 0,
    }

    // Calculate completion rate
    const completionRate =
      taskStatsData.totalTasks > 0 ? Math.round((taskStatsData.completedTasks / taskStatsData.totalTasks) * 100) : 0

    const stats = {
      taskStats: {
        ...taskStatsData,
        completionRate,
      },
      paymentStats: {
        ...paymentStatsData,
        lastPaymentDate: latestPayment?.paymentDate || null,
        lastPaymentPeriod: latestPayment ? `${latestPayment.month}/${latestPayment.year}` : null,
      },
      performanceStats: {
        averageTaskCompletionTime: 2.5, // This would need actual calculation
        onTimeCompletionRate: 85, // This would need actual calculation
        qualityRating: 4.2, // This would need actual calculation
      },
    }

    res.json({
      success: true,
      data: stats,
    })
  } catch (error) {
    console.error("Error fetching user statistics:", error)
    res.status(500).json({
      success: false,
      message: "Error fetching user statistics",
      error: error.message,
    })
  }
}


module.exports = {
  getUserTaskHistory,
  getUserPaymentHistory,
  createPayment,
  updatePayment,
  deletePayment,
  getUserStats,
}
