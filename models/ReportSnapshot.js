const mongoose = require('mongoose')

const reportSnapshotSchema = new mongoose.Schema({
  date: {
    type: Date,
    required: true
  },
  period: {
    type: String,
    enum: ['daily', 'weekly', 'monthly', 'yearly'],
    required: true
  },
  // Financial metrics
  totalRevenue: { type: Number, default: 0 },
  totalProfit: { type: Number, default: 0 },
  totalExpenses: { type: Number, default: 0 },
  totalGSTAmount: { type: Number, default: 0 },
  totalDiscountAmount: { type: Number, default: 0 },
  effectiveRevenue: { type: Number, default: 0 },
  profitMargin: { type: Number, default: 0 },
  revenueGrowth: { type: Number, default: 0 },
  expenseRatio: { type: Number, default: 0 },
  
  // Order metrics
  totalOrders: { type: Number, default: 0 },
  orderGrowth: { type: Number, default: 0 },
  
  // Service metrics
  totalServices: { type: Number, default: 0 },
  serviceRevenue: { type: Number, default: 0 },
  avgServiceValue: { type: Number, default: 0 },
  
  // Task metrics
  completedTasks: { type: Number, default: 0 },
  inProgressTasks: { type: Number, default: 0 },
  pendingTasks: { type: Number, default: 0 },
  onHoldTasks: { type: Number, default: 0 },
  taskCompletionRate: { type: Number, default: 0 },
  totalLabourCost: { type: Number, default: 0 },
  totalInventoryCostOfGoodsSold: { type: Number, default: 0 },
  
  // Arrays for complex data
  highDemandItems: [{ 
    name: String, 
    soldQuantity: Number, 
    revenue: Number, 
    currentStock: Number 
  }],
  lowDemandItems: [{ 
    name: String, 
    soldQuantity: Number, 
    revenue: Number, 
    currentStock: Number 
  }],
  topCategories: [{ 
    name: String, 
    sales: Number, 
    percentage: Number 
  }],
  
  createdAt: { type: Date, default: Date.now },
  updatedAt: { type: Date, default: Date.now }
})

// Create compound index for efficient querying
reportSnapshotSchema.index({ date: 1, period: 1 }, { unique: true })

module.exports = mongoose.model('ReportSnapshot', reportSnapshotSchema)