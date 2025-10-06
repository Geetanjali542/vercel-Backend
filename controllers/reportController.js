// const Bill = require("../models/Bill")
// const Task = require("../models/Task")
// const Inventory = require("../models/Inventory")
// const Category = require("../models/Category")
// const Service = require("../models/Service")
// const SparePartsSale = require("../models/SparePartsSale")
// const Payment = require("../models/Payment")
// const SupplierPayment = require("../models/SupplierPayment")
// const User = require("../models/User")
// const Supplier = require("../models/Supplier")

// const getDateRange = (period, targetDate) => {
//   const date = new Date(targetDate)
//   let startDate, endDate

//   switch (period) {
//     case "daily":
//       startDate = new Date(date.getFullYear(), date.getMonth(), date.getDate(), 0, 0, 0)
//       endDate = new Date(date.getFullYear(), date.getMonth(), date.getDate(), 23, 59, 59)
//       break
//     case "weekly":
//       const dayOfWeek = date.getDay()
//       startDate = new Date(date)
//       startDate.setDate(date.getDate() - dayOfWeek)
//       startDate.setHours(0, 0, 0, 0)
//       endDate = new Date(startDate)
//       endDate.setDate(startDate.getDate() + 6)
//       endDate.setHours(23, 59, 59, 999)
//       break
//     case "monthly":
//       startDate = new Date(date.getFullYear(), date.getMonth(), 1, 0, 0, 0)
//       endDate = new Date(date.getFullYear(), date.getMonth() + 1, 0, 23, 59, 59)
//       break
//     case "yearly":
//       startDate = new Date(date.getFullYear(), 0, 1, 0, 0, 0)
//       endDate = new Date(date.getFullYear(), 11, 31, 23, 59, 59)
//       break
//     default:
//       throw new Error("Invalid period")
//   }

//   return { startDate, endDate }
// }

// const generateReport = async (req, res) => {
//   try {
//     console.log("🚀 Starting report generation...");
//     console.log("📝 Query params:", req.query);
    
//     const { period = "daily", date = new Date().toISOString().split("T")[0] } = req.query;
//     console.log("📅 Period:", period, "Date:", date);
    
//     // Use your existing getDateRange function
//     let startDate, endDate;
//     try {
//       const dateRange = getDateRange(period, date);
//       startDate = dateRange.startDate;
//       endDate = dateRange.endDate;
//       console.log("📆 Date range:", { startDate, endDate });
//       console.log("📆 Date range types:", { 
//         startType: typeof startDate, 
//         endType: typeof endDate,
//         startValid: startDate instanceof Date,
//         endValid: endDate instanceof Date 
//       });
//     } catch (dateError) {
//       console.error("❌ Error in getDateRange:", dateError);
//       return res.status(400).json({ 
//         error: "Invalid date range", 
//         details: dateError.message 
//       });
//     }

//     // ==================== DATA FETCHING ====================
//     console.log("🔍 Starting data fetching...");
    
//     // Add try-catch for each database query to identify which one fails
//     let paidBills, allBills, paidSparePartsSales, allSparePartsSales;
//     let paidUserPayments, allUserPayments, paidSupplierPayments, allSupplierPayments;
//     let allTasks, allInventory;

//     try {
//       console.log("📊 Fetching bills...");
//       // 1. BILLS - Only "Paid" status bills
//       paidBills = await Bill.find({
//         createdAt: { $gte: startDate, $lte: endDate },
//         status: "Paid",
//       })
//         .populate("items.inventory")
//         .populate("services.service");
//       console.log(`✅ Found ${paidBills.length} paid bills`);

//       // 2. ALL BILLS for status analysis
//       allBills = await Bill.find({
//         createdAt: { $gte: startDate, $lte: endDate },
//       });
//       console.log(`✅ Found ${allBills.length} total bills`);
//     } catch (billError) {
//       console.error("❌ Error fetching bills:", billError);
//       return res.status(500).json({ 
//         error: "Failed to fetch bills", 
//         details: billError.message 
//       });
//     }

//     try {
//       console.log("🔧 Fetching spare parts sales...");
//       // 3. SPARE PARTS SALES - Only "Paid" status
//       paidSparePartsSales = await SparePartsSale.find({
//         createdAt: { $gte: startDate, $lte: endDate },
//         status: "Paid",
//       }).populate("items.inventory");
//       console.log(`✅ Found ${paidSparePartsSales.length} paid spare parts sales`);

//       // 4. ALL SPARE PARTS SALES for status analysis
//       allSparePartsSales = await SparePartsSale.find({
//         createdAt: { $gte: startDate, $lte: endDate },
//       });
//       console.log(`✅ Found ${allSparePartsSales.length} total spare parts sales`);
//     } catch (sparePartsError) {
//       console.error("❌ Error fetching spare parts:", sparePartsError);
//       return res.status(500).json({ 
//         error: "Failed to fetch spare parts sales", 
//         details: sparePartsError.message 
//       });
//     }

//     try {
//       console.log("💰 Fetching user payments...");
//       // 5. USER PAYMENTS - Only "Paid" status
//       paidUserPayments = await Payment.find({
//         paymentDate: { $gte: startDate, $lte: endDate },
//         status: "Paid",
//       }).populate("user");
//       console.log(`✅ Found ${paidUserPayments.length} paid user payments`);

//       // 6. ALL USER PAYMENTS for status analysis
//       allUserPayments = await Payment.find({
//         paymentDate: { $gte: startDate, $lte: endDate },
//       });
//       console.log(`✅ Found ${allUserPayments.length} total user payments`);
//     } catch (userPaymentError) {
//       console.error("❌ Error fetching user payments:", userPaymentError);
//       return res.status(500).json({ 
//         error: "Failed to fetch user payments", 
//         details: userPaymentError.message 
//       });
//     }

//     try {
//       console.log("🏪 Fetching supplier payments...");
//       // 7. SUPPLIER PAYMENTS - Only "Paid" status
//       paidSupplierPayments = await SupplierPayment.find({
//         paymentDate: { $gte: startDate, $lte: endDate },
//         status: "Paid",
//       }).populate("supplier");
//       console.log(`✅ Found ${paidSupplierPayments.length} paid supplier payments`);

//       // 8. ALL SUPPLIER PAYMENTS for status analysis
//       allSupplierPayments = await SupplierPayment.find({
//         paymentDate: { $gte: startDate, $lte: endDate },
//       });
//       console.log(`✅ Found ${allSupplierPayments.length} total supplier payments`);
//     } catch (supplierPaymentError) {
//       console.error("❌ Error fetching supplier payments:", supplierPaymentError);
//       return res.status(500).json({ 
//         error: "Failed to fetch supplier payments", 
//         details: supplierPaymentError.message 
//       });
//     }

//     try {
//       console.log("📋 Fetching tasks...");
//       // 9. TASKS
//       allTasks = await Task.find({
//         createdAt: { $gte: startDate, $lte: endDate },
//       });
//       console.log(`✅ Found ${allTasks.length} tasks`);
//     } catch (taskError) {
//       console.error("❌ Error fetching tasks:", taskError);
//       return res.status(500).json({ 
//         error: "Failed to fetch tasks", 
//         details: taskError.message 
//       });
//     }

//     try {
//       console.log("📦 Fetching inventory...");
//       // 10. INVENTORY for current stock analysis
//       allInventory = await Inventory.find({}).populate("category");
//       console.log(`✅ Found ${allInventory.length} inventory items`);
//     } catch (inventoryError) {
//       console.error("❌ Error fetching inventory:", inventoryError);
//       return res.status(500).json({ 
//         error: "Failed to fetch inventory", 
//         details: inventoryError.message 
//       });
//     }

//     console.log("🧮 Starting calculations...");

//     // ==================== FINANCIAL CALCULATIONS ====================
//     // Add safety checks for calculations
//     try {
//       // 1. REVENUE CALCULATION (Only from Paid Bills)
//       const billRevenue = paidBills.reduce((sum, bill) => {
//         const amount = bill.totalAmount || 0;
//         if (typeof amount !== 'number' || isNaN(amount)) {
//           console.warn(`⚠️ Invalid totalAmount in bill ${bill._id}:`, amount);
//           return sum;
//         }
//         return sum + amount;
//       }, 0);
//       console.log(`💵 Bill Revenue: ${billRevenue}`);

//       // 2. SPARE PARTS REVENUE (Only from Paid Spare Parts Sales)
//       const sparePartsRevenue = paidSparePartsSales.reduce((sum, sale) => {
//         const amount = sale.totalAmount || 0;
//         if (typeof amount !== 'number' || isNaN(amount)) {
//           console.warn(`⚠️ Invalid totalAmount in spare parts sale ${sale._id}:`, amount);
//           return sum;
//         }
//         return sum + amount;
//       }, 0);
//       console.log(`🔧 Spare Parts Revenue: ${sparePartsRevenue}`);

//       // 3. TOTAL REVENUE (Main Business Revenue - Bills Only)
//       const totalRevenue = billRevenue;
//       console.log(`💰 Total Revenue: ${totalRevenue}`);

//       // 4. GST AMOUNT (Only from Paid Bills)
//       const totalGSTAmount = paidBills.reduce((sum, bill) => {
//         const gst = bill.gstAmount || 0;
//         if (typeof gst !== 'number' || isNaN(gst)) {
//           console.warn(`⚠️ Invalid gstAmount in bill ${bill._id}:`, gst);
//           return sum;
//         }
//         return sum + gst;
//       }, 0);
//       console.log(`🏛️ Total GST: ${totalGSTAmount}`);

//       // 5. DISCOUNT AMOUNT (Only from Paid Bills)
//       const totalDiscountAmount = paidBills.reduce((sum, bill) => {
//         const discount = bill.discountAmount || 0;
//         if (typeof discount !== 'number' || isNaN(discount)) {
//           console.warn(`⚠️ Invalid discountAmount in bill ${bill._id}:`, discount);
//           return sum;
//         }
//         return sum + discount;
//       }, 0);
//       console.log(`🎯 Total Discount: ${totalDiscountAmount}`);

//       // 6. EFFECTIVE REVENUE
//       const effectiveRevenue = totalRevenue - totalDiscountAmount;
//       console.log(`✨ Effective Revenue: ${effectiveRevenue}`);

//       // 7. COST OF GOODS SOLD (COGS) - Only from Paid Bills
//       let totalInventoryCostOfGoodsSold = 0;
//       paidBills.forEach((bill) => {
//         if (bill.items && Array.isArray(bill.items) && bill.items.length > 0) {
//           bill.items.forEach((item) => {
//             if (item.inventory && item.inventory.costPrice && item.quantity) {
//               const cost = item.inventory.costPrice * item.quantity;
//               if (typeof cost === 'number' && !isNaN(cost)) {
//                 totalInventoryCostOfGoodsSold += cost;
//               } else {
//                 console.warn(`⚠️ Invalid cost calculation for item in bill ${bill._id}`);
//               }
//             }
//           });
//         }
//       });
//       console.log(`📊 Total COGS: ${totalInventoryCostOfGoodsSold}`);

//       // Continue with rest of calculations...
//       // (Rest of your calculation code here, with similar error checking)

//       // For now, let's create a basic response to test
//       const reportData = {
//         [period]: {
//           totalRevenue,
//           billRevenue,
//           sparePartsRevenue,
//           effectiveRevenue,
//           totalGSTAmount,
//           totalDiscountAmount,
//           totalInventoryCostOfGoodsSold,
          
//           // Basic counts
//           totalOrders: allBills.length,
//           paidBills: paidBills.length,
//           totalSparePartsSales: allSparePartsSales.length,
//           paidSparePartsSales: paidSparePartsSales.length,
          
//           // Add more fields as needed
//           debug: {
//             dataFetched: true,
//             billsCount: paidBills.length,
//             sparePartsCount: paidSparePartsSales.length,
//             inventoryCount: allInventory.length
//           }
//         },
//       };

//       console.log("✅ Report generated successfully");
//       res.json(reportData);

//     } catch (calculationError) {
//       console.error("❌ Error in calculations:", calculationError);
//       return res.status(500).json({ 
//         error: "Failed in calculations", 
//         details: calculationError.message,
//         stack: calculationError.stack
//       });
//     }

//   } catch (error) {
//     console.error("❌ Unexpected error in generateReport:", error);
//     console.error("Stack trace:", error.stack);
//     res.status(500).json({ 
//       error: "Failed to generate report", 
//       details: error.message,
//       stack: process.env.NODE_ENV === 'development' ? error.stack : undefined
//     });
//   }
// };


// module.exports = { generateReport };

// module.exports = {
//   generateReport,
// }

// ----------------------------------------------------------
// const Bill = require("../models/Bill")
// const Task = require("../models/Task")
// const Inventory = require("../models/Inventory")
// const Category = require("../models/Category")
// const Service = require("../models/Service")
// const SparePartsSale = require("../models/SparePartsSale")
// const Payment = require("../models/Payment")
// const SupplierPayment = require("../models/SupplierPayment")
// const User = require("../models/User")
// const Supplier = require("../models/Supplier")

// const getDateRange = (period, targetDate) => {
//   const date = new Date(targetDate)
//   let startDate, endDate

//   switch (period) {
//     case "daily":
//       startDate = new Date(date.getFullYear(), date.getMonth(), date.getDate(), 0, 0, 0)
//       endDate = new Date(date.getFullYear(), date.getMonth(), date.getDate(), 23, 59, 59)
//       break
//     case "weekly":
//       const dayOfWeek = date.getDay()
//       startDate = new Date(date)
//       startDate.setDate(date.getDate() - dayOfWeek)
//       startDate.setHours(0, 0, 0, 0)
//       endDate = new Date(startDate)
//       endDate.setDate(startDate.getDate() + 6)
//       endDate.setHours(23, 59, 59, 999)
//       break
//     case "monthly":
//       startDate = new Date(date.getFullYear(), date.getMonth(), 1, 0, 0, 0)
//       endDate = new Date(date.getFullYear(), date.getMonth() + 1, 0, 23, 59, 59)
//       break
//     case "yearly":
//       startDate = new Date(date.getFullYear(), 0, 1, 0, 0, 0)
//       endDate = new Date(date.getFullYear(), 11, 31, 23, 59, 59)
//       break
//     default:
//       throw new Error("Invalid period")
//   }

//   return { startDate, endDate }
// }

// const generateReport = async (req, res) => {
//   try {
//     console.log("🚀 Starting report generation...")
//     console.log("📝 Query params:", req.query)

//     const { period = "daily", date = new Date().toISOString().split("T")[0] } = req.query
//     console.log("📅 Period:", period, "Date:", date)

//     let startDate, endDate
//     try {
//       const dateRange = getDateRange(period, date)
//       startDate = dateRange.startDate
//       endDate = dateRange.endDate
//       console.log("📆 Date range:", { startDate, endDate })
//       console.log("📆 Date range types:", {
//         startType: typeof startDate,
//         endType: typeof endDate,
//         startValid: startDate instanceof Date,
//         endValid: endDate instanceof Date,
//       })
//     } catch (dateError) {
//       console.error("❌ Error in getDateRange:", dateError)
//       return res.status(400).json({
//         error: "Invalid date range",
//         details: dateError.message,
//       })
//     }

//     console.log("🔍 Starting data fetching...")

//     let paidBills, allBills, paidSparePartsSales, allSparePartsSales
//     let paidUserPayments, allUserPayments, paidSupplierPayments, allSupplierPayments
//     let allTasks, allInventory

//     try {
//       console.log("📊 Fetching bills...")
//       // 1. BILLS - Only "Paid" status bills
//       paidBills = await Bill.find({
//         createdAt: { $gte: startDate, $lte: endDate },
//         status: "Paid",
//       })
//         .populate("items.inventory")
//         .populate("services.service")
//       console.log(`✅ Found ${paidBills.length} paid bills`)

//       // 2. ALL BILLS for status analysis
//       allBills = await Bill.find({
//         createdAt: { $gte: startDate, $lte: endDate },
//       })
//       console.log(`✅ Found ${allBills.length} total bills`)
//     } catch (billError) {
//       console.error("❌ Error fetching bills:", billError)
//       return res.status(500).json({
//         error: "Failed to fetch bills",
//         details: billError.message,
//       })
//     }

//     try {
//       console.log("🔧 Fetching spare parts sales...")
//       paidSparePartsSales = await SparePartsSale.find({
//         createdAt: { $gte: startDate, $lte: endDate },
//         status: "Paid",
//       }).populate("items.inventory")
//       console.log(`✅ Found ${paidSparePartsSales.length} paid spare parts sales`)

//       allSparePartsSales = await SparePartsSale.find({
//         createdAt: { $gte: startDate, $lte: endDate },
//       })
//       console.log(`✅ Found ${allSparePartsSales.length} total spare parts sales`)
//     } catch (sparePartsError) {
//       console.error("❌ Error fetching spare parts:", sparePartsError)
//       return res.status(500).json({
//         error: "Failed to fetch spare parts sales",
//         details: sparePartsError.message,
//       })
//     }

//     try {
//       console.log("💰 Fetching user payments...")
//       paidUserPayments = await Payment.find({
//         paymentDate: { $gte: startDate, $lte: endDate },
//         status: "Paid",
//       }).populate("user")
//       console.log(`✅ Found ${paidUserPayments.length} paid user payments`)

//       allUserPayments = await Payment.find({
//         paymentDate: { $gte: startDate, $lte: endDate },
//       })
//       console.log(`✅ Found ${allUserPayments.length} total user payments`)
//     } catch (userPaymentError) {
//       console.error("❌ Error fetching user payments:", userPaymentError)
//       return res.status(500).json({
//         error: "Failed to fetch user payments",
//         details: userPaymentError.message,
//       })
//     }

//     try {
//       console.log("🏪 Fetching supplier payments...")
//       paidSupplierPayments = await SupplierPayment.find({
//         paymentDate: { $gte: startDate, $lte: endDate },
//         status: "Paid",
//       }).populate("supplier")
//       console.log(`✅ Found ${paidSupplierPayments.length} paid supplier payments`)

//       allSupplierPayments = await SupplierPayment.find({
//         paymentDate: { $gte: startDate, $lte: endDate },
//       })
//       console.log(`✅ Found ${allSupplierPayments.length} total supplier payments`)
//     } catch (supplierPaymentError) {
//       console.error("❌ Error fetching supplier payments:", supplierPaymentError)
//       return res.status(500).json({
//         error: "Failed to fetch supplier payments",
//         details: supplierPaymentError.message,
//       })
//     }

//     try {
//       console.log("📋 Fetching tasks...")
//       allTasks = await Task.find({
//         createdAt: { $gte: startDate, $lte: endDate },
//       })
//       console.log(`✅ Found ${allTasks.length} tasks`)
//     } catch (taskError) {
//       console.error("❌ Error fetching tasks:", taskError)
//       return res.status(500).json({
//         error: "Failed to fetch tasks",
//         details: taskError.message,
//       })
//     }

//     try {
//       console.log("📦 Fetching inventory...")
//       allInventory = await Inventory.find({}).populate("category")
//       console.log(`✅ Found ${allInventory.length} inventory items`)
//     } catch (inventoryError) {
//       console.error("❌ Error fetching inventory:", inventoryError)
//       return res.status(500).json({
//         error: "Failed to fetch inventory",
//         details: inventoryError.message,
//       })
//     }

//     console.log("🧮 Starting calculations...")

//     try {
//       // 1. REVENUE CALCULATION (Only from Paid Bills)
//       const billRevenue = paidBills.reduce((sum, bill) => {
//         const amount = bill.totalAmount || 0
//         if (typeof amount !== "number" || isNaN(amount)) {
//           console.warn(`⚠️ Invalid totalAmount in bill ${bill._id}:`, amount)
//           return sum
//         }
//         return sum + amount
//       }, 0)
//       console.log(`💵 Bill Revenue: ${billRevenue}`)

//       // 2. SPARE PARTS REVENUE (Only from Paid Spare Parts Sales)
//       const sparePartsRevenue = paidSparePartsSales.reduce((sum, sale) => {
//         const amount = sale.totalAmount || 0
//         if (typeof amount !== "number" || isNaN(amount)) {
//           console.warn(`⚠️ Invalid totalAmount in spare parts sale ${sale._id}:`, amount)
//           return sum
//         }
//         return sum + amount
//       }, 0)
//       console.log(`🔧 Spare Parts Revenue: ${sparePartsRevenue}`)

//       // 3. TOTAL REVENUE (Main Business Revenue - Bills Only)
//       const totalRevenue = billRevenue
//       console.log(`💰 Total Revenue: ${totalRevenue}`)

//       // 4. GST AMOUNT (Only from Paid Bills)
//       const totalGSTAmount = paidBills.reduce((sum, bill) => {
//         const gst = bill.gstAmount || 0
//         if (typeof gst !== "number" || isNaN(gst)) {
//           console.warn(`⚠️ Invalid gstAmount in bill ${bill._id}:`, gst)
//           return sum
//         }
//         return sum + gst
//       }, 0)
//       console.log(`🏛️ Total GST: ${totalGSTAmount}`)

//       // 5. DISCOUNT AMOUNT (Only from Paid Bills)
//       const totalDiscountAmount = paidBills.reduce((sum, bill) => {
//         const discount = bill.discountAmount || 0
//         if (typeof discount !== "number" || isNaN(discount)) {
//           console.warn(`⚠️ Invalid discountAmount in bill ${bill._id}:`, discount)
//           return sum
//         }
//         return sum + discount
//       }, 0)
//       console.log(`🎯 Total Discount: ${totalDiscountAmount}`)

//       // 6. EFFECTIVE REVENUE
//       const effectiveRevenue = totalRevenue - totalDiscountAmount
//       console.log(`✨ Effective Revenue: ${effectiveRevenue}`)

//       // 7. COST OF GOODS SOLD (COGS) - Only from Paid Bills
//       let totalInventoryCostOfGoodsSold = 0
//       paidBills.forEach((bill) => {
//         if (bill.items && Array.isArray(bill.items) && bill.items.length > 0) {
//           bill.items.forEach((item) => {
//             if (item.inventory && item.inventory.costPrice && item.quantity) {
//               const cost = item.inventory.costPrice * item.quantity
//               if (typeof cost === "number" && !isNaN(cost)) {
//                 totalInventoryCostOfGoodsSold += cost
//               } else {
//                 console.warn(`⚠️ Invalid cost calculation for item in bill ${bill._id}`)
//               }
//             }
//           })
//         }
//       })
//       console.log(`📊 Total COGS: ${totalInventoryCostOfGoodsSold}`)

//       // 8. SERVICE REVENUE (Only from Paid Bills)
//       let serviceRevenue = 0
//       paidBills.forEach((bill) => {
//         if (bill.services && Array.isArray(bill.services) && bill.services.length > 0) {
//           bill.services.forEach((serviceItem) => {
//             if (serviceItem.service && serviceItem.unitPrice && serviceItem.quantity) {
//               const revenue = serviceItem.unitPrice * serviceItem.quantity
//               if (typeof revenue === "number" && !isNaN(revenue)) {
//                 serviceRevenue += revenue
//               } else {
//                 console.warn(`⚠️ Invalid service revenue calculation for service in bill ${bill._id}`)
//               }
//             }
//           })
//         }
//       })
//       console.log(`🔧 Service Revenue: ${serviceRevenue}`)

//       const reportData = {
//         [period]: {
//           totalRevenue,
//           billRevenue,
//           sparePartsRevenue,
//           effectiveRevenue,
//           totalGSTAmount,
//           totalDiscountAmount,
//           totalInventoryCostOfGoodsSold,
//           serviceRevenue,

//           // Basic counts
//           totalOrders: allBills.length,
//           paidBills: paidBills.length,
//           totalSparePartsSales: allSparePartsSales.length,
//           paidSparePartsSales: paidSparePartsSales.length,

//           debug: {
//             dataFetched: true,
//             billsCount: paidBills.length,
//             sparePartsCount: paidSparePartsSales.length,
//             inventoryCount: allInventory.length,
//             servicesPopulated: paidBills.some(
//               (bill) => bill.services && bill.services.length > 0 && bill.services[0].service,
//             ),
//           },
//         },
//       }

//       console.log("✅ Report generated successfully")
//       res.json(reportData)
//     } catch (calculationError) {
//       console.error("❌ Error in calculations:", calculationError)
//       return res.status(500).json({
//         error: "Failed in calculations",
//         details: calculationError.message,
//         stack: calculationError.stack,
//       })
//     }
//   } catch (error) {
//     console.error("❌ Unexpected error in generateReport:", error)
//     console.error("Stack trace:", error.stack)
//     res.status(500).json({
//       error: "Failed to generate report",
//       details: error.message,
//       stack: process.env.NODE_ENV === "development" ? error.stack : undefined,
//     })
//   }
// }

// module.exports = {
//   generateReport,
// }

// ----------------------------------------------

const Bill = require("../models/Bill")
const Task = require("../models/Task")
const Inventory = require("../models/Inventory")
const Category = require("../models/Category")
const Service = require("../models/Service")
const SparePartsSale = require("../models/SparePartsSale")
const Payment = require("../models/Payment")
const SupplierPayment = require("../models/SupplierPayment")
const User = require("../models/User")
const Supplier = require("../models/Supplier")

const getDateRange = (period, targetDate) => {
  const date = new Date(targetDate)
  let startDate, endDate

  switch (period) {
    case "daily":
      startDate = new Date(date.getFullYear(), date.getMonth(), date.getDate(), 0, 0, 0)
      endDate = new Date(date.getFullYear(), date.getMonth(), date.getDate(), 23, 59, 59)
      break
    case "weekly":
      const dayOfWeek = date.getDay()
      startDate = new Date(date)
      startDate.setDate(date.getDate() - dayOfWeek)
      startDate.setHours(0, 0, 0, 0)
      endDate = new Date(startDate)
      endDate.setDate(startDate.getDate() + 6)
      endDate.setHours(23, 59, 59, 999)
      break
    case "monthly":
      startDate = new Date(date.getFullYear(), date.getMonth(), 1, 0, 0, 0)
      endDate = new Date(date.getFullYear(), date.getMonth() + 1, 0, 23, 59, 59)
      break
    case "yearly":
      startDate = new Date(date.getFullYear(), 0, 1, 0, 0, 0)
      endDate = new Date(date.getFullYear(), 11, 31, 23, 59, 59)
      break
    default:
      throw new Error("Invalid period")
  }

  return { startDate, endDate }
}

const generateReport = async (req, res) => {
  try {
    const { period = "daily", date = new Date().toISOString().split("T")[0] } = req.query
    const { startDate, endDate } = getDateRange(period, date)

    // ==================== DATA FETCHING ====================
    // Only fetch records within the date range and with "Paid" status where applicable

    // 1. BILLS - Only "Paid" status bills
    const paidBills = await Bill.find({
      createdAt: { $gte: startDate, $lte: endDate },
      status: "Paid",
    }).populate("items.inventory")

    // 2. ALL BILLS for status analysis
    const allBills = await Bill.find({
      createdAt: { $gte: startDate, $lte: endDate },
    })

    // 3. SPARE PARTS SALES - Only "Paid" status
    const paidSparePartsSales = await SparePartsSale.find({
      createdAt: { $gte: startDate, $lte: endDate },
      status: "Paid",
    }).populate("items.inventory")

    // 4. ALL SPARE PARTS SALES for status analysis
    const allSparePartsSales = await SparePartsSale.find({
      createdAt: { $gte: startDate, $lte: endDate },
    })

    // 5. USER PAYMENTS - Only "Paid" status
    const paidUserPayments = await Payment.find({
      paymentDate: { $gte: startDate, $lte: endDate },
      status: "Paid",
    }).populate("user")

    // 6. ALL USER PAYMENTS for status analysis
    const allUserPayments = await Payment.find({
      paymentDate: { $gte: startDate, $lte: endDate },
    })

    // 7. SUPPLIER PAYMENTS - Only "Paid" status
    const paidSupplierPayments = await SupplierPayment.find({
      paymentDate: { $gte: startDate, $lte: endDate },
      status: "Paid",
    }).populate("supplier")

    // 8. ALL SUPPLIER PAYMENTS for status analysis
    const allSupplierPayments = await SupplierPayment.find({
      paymentDate: { $gte: startDate, $lte: endDate },
    })

    // 9. TASKS
    const allTasks = await Task.find({
      createdAt: { $gte: startDate, $lte: endDate },
    })

    // 10. INVENTORY for current stock analysis
    const allInventory = await Inventory.find({}).populate("category")

    // ==================== FINANCIAL CALCULATIONS ====================

    // 1. REVENUE CALCULATION (Only from Paid Bills)
    // Formula: Sum of totalAmount from all paid bills
    const billRevenue = paidBills.reduce((sum, bill) => sum + (bill.totalAmount || 0), 0)

    // 2. SPARE PARTS REVENUE (Only from Paid Spare Parts Sales)
    // Formula: Sum of totalAmount from all paid spare parts sales
    // NOTE: This is NOT included in main revenue calculation as it's separate business line
    const sparePartsRevenue = paidSparePartsSales.reduce((sum, sale) => sum + (sale.totalAmount || 0), 0)

    // 3. TOTAL REVENUE (Main Business Revenue - Bills Only)
    // Formula: billRevenue (spare parts revenue is tracked separately)
    const totalRevenue = billRevenue

    // 4. GST AMOUNT (Only from Paid Bills)
    // Formula: Sum of taxAmount from all paid bills
    const totalGSTAmount = paidBills.reduce((sum, bill) => sum + (bill.taxAmount || 0), 0)

    // 5. DISCOUNT AMOUNT (Only from Paid Bills)
    // Formula: Sum of discount from all paid bills
    const totalDiscountAmount = paidBills.reduce((sum, bill) => sum + (bill.discount || 0), 0)

    // 6. EFFECTIVE REVENUE
    // Formula: totalRevenue - totalDiscountAmount
    const effectiveRevenue = totalRevenue - totalDiscountAmount

    // 7. COST OF GOODS SOLD (COGS) - Only from Paid Bills
    // Formula: Sum of (inventory.costPrice * quantity) for all items in paid bills
    let totalInventoryCostOfGoodsSold = 0
    paidBills.forEach((bill) => {
      if (bill.items && bill.items.length > 0) {
        bill.items.forEach((item) => {
          if (item.inventory && item.inventory.costPrice) {
            totalInventoryCostOfGoodsSold += item.inventory.costPrice * item.quantity
          }
        })
      }
    })

    // 8. SERVICE REVENUE (Only from Paid Bills)
    // Formula: Sum of (service.price * service.quantity) for all services in paid bills
    let serviceRevenue = 0
    paidBills.forEach((bill) => {
      if (bill.services && bill.services.length > 0) {
        bill.services.forEach((service) => {
          if (service.price && service.quantity) {
            serviceRevenue += service.price * service.quantity
          }
        })
      }
    })

    // 9. LABOUR COST (Only from Paid User Payments)
    // Formula: Sum of netAmount from all paid user payments
    const totalLabourCost = paidUserPayments.reduce((sum, payment) => sum + (payment.netAmount || 0), 0)

    // 10. SUPPLIER EXPENSES (Only from Paid Supplier Payments)
    // Formula: Sum of amount from all paid supplier payments
    const totalSupplierExpenses = paidSupplierPayments.reduce((sum, payment) => sum + (payment.amount || 0), 0)

    // 11. TOTAL EXPENSES
    // Formula: totalSupplierExpenses + totalLabourCost
    const totalExpenses = totalSupplierExpenses + totalLabourCost

    // 12. GROSS PROFIT
    // Formula: effectiveRevenue - totalInventoryCostOfGoodsSold
    const grossProfit = effectiveRevenue - totalInventoryCostOfGoodsSold

    // 13. NET PROFIT
    // Formula: grossProfit - totalExpenses
    const netProfit = grossProfit - totalExpenses

    // 14. PROFIT MARGINS
    // Gross Profit Margin = (grossProfit / effectiveRevenue) * 100
    const grossProfitMargin = effectiveRevenue > 0 ? (grossProfit / effectiveRevenue) * 100 : 0

    // Net Profit Margin = (netProfit / effectiveRevenue) * 100
    const netProfitMargin = effectiveRevenue > 0 ? (netProfit / effectiveRevenue) * 100 : 0

    // Service Profit Margin = (serviceRevenue / effectiveRevenue) * 100
    const serviceProfitMargin = effectiveRevenue > 0 ? (serviceRevenue / effectiveRevenue) * 100 : 0

    // 15. FINANCIAL RATIOS
    // Expense Ratio = (totalExpenses / totalRevenue) * 100
    const expenseRatio = totalRevenue > 0 ? (totalExpenses / totalRevenue) * 100 : 0

    // Discount Ratio = (totalDiscountAmount / totalRevenue) * 100
    const discountRatio = totalRevenue > 0 ? (totalDiscountAmount / totalRevenue) * 100 : 0

    // GST Ratio = (totalGSTAmount / totalRevenue) * 100
    const gstRatio = totalRevenue > 0 ? (totalGSTAmount / totalRevenue) * 100 : 0

    // ==================== INVENTORY ANALYSIS ====================

    // 1. ITEM SALES ANALYSIS (Only from Paid Bills)
    const itemSales = {}
    paidBills.forEach((bill) => {
      if (bill.items && bill.items.length > 0) {
        bill.items.forEach((item) => {
          if (item.inventory) {
            const itemId = item.inventory._id.toString()
            if (!itemSales[itemId]) {
              itemSales[itemId] = {
                name: item.inventory.name,
                soldQuantity: 0,
                revenue: 0,
                costPrice: item.inventory.costPrice || 0,
                sellingPrice: item.inventory.sellingPrice || 0,
                currentStock: item.inventory.quantity || 0,
              }
            }
            itemSales[itemId].soldQuantity += item.quantity
            itemSales[itemId].revenue += (item.inventory.sellingPrice || 0) * item.quantity
          }
        })
      }
    })

    // 2. HIGH DEMAND ITEMS (Top 5 by quantity sold)
    const highDemandItems = Object.values(itemSales)
      .sort((a, b) => b.soldQuantity - a.soldQuantity)
      .slice(0, 5)

    // 3. LOW DEMAND ITEMS (Bottom 5 by quantity sold, excluding zero sales)
    const lowDemandItems = Object.values(itemSales)
      .filter((item) => item.soldQuantity > 0)
      .sort((a, b) => a.soldQuantity - b.soldQuantity)
      .slice(0, 5)

    // 4. INVENTORY METRICS
    const totalInventoryItems = allInventory.length
    const lowStockItems = allInventory.filter((item) => item.quantity <= (item.minQuantity || 5)).length
    const outOfStockItems = allInventory.filter((item) => item.quantity === 0).length

    // Total Inventory Value = Sum of (costPrice * quantity) for all inventory
    const totalInventoryValue = allInventory.reduce(
      (sum, item) => sum + (item.costPrice || 0) * (item.quantity || 0),
      0,
    )

    // Sold Inventory Value = totalInventoryCostOfGoodsSold
    const soldInventoryValue = totalInventoryCostOfGoodsSold

    // Average Item Value = totalInventoryValue / totalInventoryItems
    const avgInventoryItemValue = totalInventoryItems > 0 ? totalInventoryValue / totalInventoryItems : 0

    // Inventory Turnover = soldInventoryValue / totalInventoryValue
    const inventoryTurnover = totalInventoryValue > 0 ? soldInventoryValue / totalInventoryValue : 0
    const inventoryTurnoverRate = inventoryTurnover * 100

    // Inventory Profit Margin = ((sellingPrice - costPrice) / sellingPrice) * 100 (average)
    let totalInventoryProfitMargin = 0
    let itemsWithPricing = 0
    allInventory.forEach((item) => {
      if (item.sellingPrice > 0 && item.costPrice > 0) {
        totalInventoryProfitMargin += ((item.sellingPrice - item.costPrice) / item.sellingPrice) * 100
        itemsWithPricing++
      }
    })
    const avgInventoryProfitMargin = itemsWithPricing > 0 ? totalInventoryProfitMargin / itemsWithPricing : 0

    // ==================== BILL ANALYSIS ====================

    // Bill Status Breakdown
    const paidBillsCount = allBills.filter((bill) => bill.status === "Paid").length
    const completedBillsCount = allBills.filter((bill) => bill.status === "Completed").length
    const pendingBillsCount = allBills.filter((bill) => bill.status === "Pending").length
    const draftBillsCount = allBills.filter((bill) => bill.status === "Draft").length
    const cancelledBillsCount = allBills.filter((bill) => bill.status === "Cancelled").length

    // Bill Completion Rate = (paidBillsCount / totalBills) * 100
    const totalBillsCount = allBills.length
    const billCompletionRate = totalBillsCount > 0 ? (paidBillsCount / totalBillsCount) * 100 : 0

    // Average Bill Value = totalRevenue / paidBillsCount
    const averageBillValue = paidBillsCount > 0 ? totalRevenue / paidBillsCount : 0

    // Bills with Services/Items
    const billsWithServices = paidBills.filter((bill) => bill.services && bill.services.length > 0).length
    const billsWithItems = paidBills.filter((bill) => bill.items && bill.items.length > 0).length

    // ==================== SPARE PARTS SALES ANALYSIS ====================

    // Spare Parts Status Breakdown
    const paidSparePartsCount = allSparePartsSales.filter((sale) => sale.status === "Paid").length
    const pendingSparePartsCount = allSparePartsSales.filter((sale) => sale.status === "Pending").length
    const cancelledSparePartsCount = allSparePartsSales.filter((sale) => sale.status === "Cancelled").length

    // Spare Parts Metrics
    const totalSparePartsSales = allSparePartsSales.length
    const sparePartsSalesGrowth = 0 // Would need previous period data for actual calculation

    // Shop vs Customer Sales
    const shopSparePartsSales = paidSparePartsSales.filter((sale) => sale.saleType === "Shop").length
    const customerSparePartsSales = paidSparePartsSales.filter((sale) => sale.saleType === "Customer").length

    // Revenue breakdown
    const shopSparePartsRevenue = paidSparePartsSales
      .filter((sale) => sale.saleType === "Shop")
      .reduce((sum, sale) => sum + (sale.totalAmount || 0), 0)
    const customerSparePartsRevenue = paidSparePartsSales
      .filter((sale) => sale.saleType === "Customer")
      .reduce((sum, sale) => sum + (sale.totalAmount || 0), 0)

    // Average values
    const avgSparePartsSaleValue = paidSparePartsCount > 0 ? sparePartsRevenue / paidSparePartsCount : 0

    // Average items per sale
    let totalItemsInSales = 0
    paidSparePartsSales.forEach((sale) => {
      if (sale.items) totalItemsInSales += sale.items.length
    })
    const avgItemsPerSpareParts = paidSparePartsCount > 0 ? totalItemsInSales / paidSparePartsCount : 0

    // ==================== USER PAYMENT ANALYSIS ====================

    // User Payment Status Breakdown
    const paidUserPaymentsCount = allUserPayments.filter((payment) => payment.status === "Paid").length
    const pendingUserPaymentsCount = allUserPayments.filter((payment) => payment.status === "Pending").length
    const cancelledUserPaymentsCount = allUserPayments.filter((payment) => payment.status === "Cancelled").length

    // User Payment Completion Rate
    const totalUserPaymentsCount = allUserPayments.length
    const userPaymentCompletionRate =
      totalUserPaymentsCount > 0 ? (paidUserPaymentsCount / totalUserPaymentsCount) * 100 : 0

    // Payment amounts (only paid)
    const totalUserPaymentAmount = paidUserPayments.reduce((sum, payment) => sum + (payment.netAmount || 0), 0)
    const avgUserPaymentAmount = paidUserPaymentsCount > 0 ? totalUserPaymentAmount / paidUserPaymentsCount : 0

    // Payment method breakdown (only paid)
    const cashUserPayments = paidUserPayments.filter((payment) => payment.paymentMethod === "Cash").length
    const upiUserPayments = paidUserPayments.filter((payment) => payment.paymentMethod === "UPI").length

    // Additional payment metrics (only paid)
    const totalBonusPaid = paidUserPayments.reduce((sum, payment) => sum + (payment.bonus || 0), 0)
    const totalDeductions = paidUserPayments.reduce((sum, payment) => sum + (payment.deductions || 0), 0)
    const totalAdvancePayments = paidUserPayments.reduce((sum, payment) => sum + (payment.advanceAmount || 0), 0)
    const totalRemainingPayments = paidUserPayments.reduce((sum, payment) => sum + (payment.remainingAmount || 0), 0)

    // Unique employees with payments
    const uniqueEmployees = [...new Set(paidUserPayments.map((payment) => payment.user?._id?.toString()))]
    const totalEmployeesWithPayments = uniqueEmployees.length

    // ==================== SUPPLIER PAYMENT ANALYSIS ====================

    // Supplier Payment Status Breakdown
    const completedSupplierPayments = allSupplierPayments.filter((payment) => payment.status === "Paid").length
    const pendingSupplierPayments = allSupplierPayments.filter((payment) => payment.status === "Pending").length
    const failedSupplierPayments = allSupplierPayments.filter((payment) => payment.status === "Failed").length
    const cancelledSupplierPayments = allSupplierPayments.filter((payment) => payment.status === "Cancelled").length

    // Supplier Payment Completion Rate
    const totalSupplierPaymentsCount = allSupplierPayments.length
    const supplierPaymentCompletionRate =
      totalSupplierPaymentsCount > 0 ? (completedSupplierPayments / totalSupplierPaymentsCount) * 100 : 0

    // Payment amounts (only paid)
    const totalSupplierPaymentAmount = paidSupplierPayments.reduce((sum, payment) => sum + (payment.amount || 0), 0)
    const avgSupplierPaymentAmount =
      completedSupplierPayments > 0 ? totalSupplierPaymentAmount / completedSupplierPayments : 0

    // Payment method breakdown (only paid)
    const upiSupplierPayments = paidSupplierPayments.filter((payment) => payment.paymentMethod === "UPI").length
    const cashSupplierPayments = paidSupplierPayments.filter((payment) => payment.paymentMethod === "Cash").length

    // ==================== TASK ANALYSIS ====================

    // Task Status Breakdown
    const completedTasks = allTasks.filter((task) => task.status === "Completed").length
    const inProgressTasks = allTasks.filter((task) => task.status === "In Progress").length
    const pendingTasks = allTasks.filter((task) => task.status === "Pending").length
    const onHoldTasks = allTasks.filter((task) => task.status === "On Hold").length

    // Task Completion Rate
    const totalTasksCount = allTasks.length
    const taskCompletionRate = totalTasksCount > 0 ? (completedTasks / totalTasksCount) * 100 : 0

    // ==================== CATEGORY ANALYSIS ====================

    // Category Performance (only from paid bills)
    const categoryPerformance = {}
    paidBills.forEach((bill) => {
      if (bill.items && bill.items.length > 0) {
        bill.items.forEach((item) => {
          if (item.inventory && item.inventory.category) {
            const categoryName = item.inventory.category.name
            if (!categoryPerformance[categoryName]) {
              categoryPerformance[categoryName] = { name: categoryName, sales: 0 }
            }
            categoryPerformance[categoryName].sales += (item.inventory.sellingPrice || 0) * item.quantity
          }
        })
      }
    })

    // Top Categories
    const topCategories = Object.values(categoryPerformance)
      .sort((a, b) => b.sales - a.sales)
      .slice(0, 5)
      .map((category) => ({
        ...category,
        percentage: totalRevenue > 0 ? (category.sales / totalRevenue) * 100 : 0,
      }))

    // Active Categories
    const activeCategories = Object.keys(categoryPerformance).length

    // ==================== SERVICE ANALYSIS ====================

    // Service metrics (only from paid bills)
    let totalServices = 0
    paidBills.forEach((bill) => {
      if (bill.services) totalServices += bill.services.length
    })

    const avgServiceValue = totalServices > 0 ? serviceRevenue / totalServices : 0

    // ==================== GROWTH CALCULATIONS ====================
    // Note: For actual growth calculations, we would need previous period data
    // These are placeholder values that would be calculated with historical data
    const revenueGrowth = 0 // Would compare with previous period
    const orderGrowth = 0 // Would compare with previous period

    // ==================== RESPONSE DATA ====================

    const reportData = {
      [period]: {
        // Financial Overview
        totalRevenue,
        billRevenue,
        sparePartsRevenue, // Tracked separately, NOT included in main revenue
        effectiveRevenue,
        totalGSTAmount,
        totalDiscountAmount,
        totalExpenses,
        totalSupplierExpenses,
        totalLabourCost,
        totalInventoryCostOfGoodsSold,
        grossProfit,
        netProfit,

        // Profit Margins
        grossProfitMargin,
        netProfitMargin,
        serviceProfitMargin,

        // Financial Ratios
        expenseRatio,
        discountRatio,
        gstRatio,

        // Growth Metrics
        revenueGrowth,
        orderGrowth,

        // Bill Analysis
        totalOrders: totalBillsCount,
        paidBills: paidBillsCount,
        completedBills: completedBillsCount,
        pendingBills: pendingBillsCount,
        draftBills: draftBillsCount,
        cancelledBills: cancelledBillsCount,
        billCompletionRate,
        totalBillRevenue: billRevenue,
        averageBillValue,
        billsWithServices,
        billsWithItems,

        // Spare Parts Analysis
        totalSparePartsSales,
        paidSparePartsSales: paidSparePartsCount,
        pendingSparePartsSales: pendingSparePartsCount,
        cancelledSparePartsSales: cancelledSparePartsCount,
        sparePartsSalesGrowth,
        shopSparePartsSales,
        customerSparePartsSales,
        totalSparePartsRevenue: sparePartsRevenue,
        shopSparePartsRevenue,
        customerSparePartsRevenue,
        avgSparePartsSaleValue,
        avgItemsPerSpareParts,

        // User Payment Analysis
        paidUserPayments: paidUserPaymentsCount,
        pendingUserPayments: pendingUserPaymentsCount,
        cancelledUserPayments: cancelledUserPaymentsCount,
        userPaymentCompletionRate,
        totalUserPaymentAmount,
        avgUserPaymentAmount,
        cashUserPayments,
        upiUserPayments,
        totalBonusPaid,
        totalDeductions,
        totalAdvancePayments,
        totalRemainingPayments,
        totalEmployeesWithPayments,

        // Supplier Payment Analysis
        completedSupplierPayments,
        pendingSupplierPayments,
        failedSupplierPayments,
        cancelledSupplierPayments,
        supplierPaymentCompletionRate,
        totalSupplierPaymentAmount,
        avgSupplierPaymentAmount,
        upiSupplierPayments,
        cashSupplierPayments,

        // Inventory Analysis
        highDemandItems,
        lowDemandItems,
        totalInventoryItems,
        lowStockItems,
        outOfStockItems,
        totalInventoryValue,
        soldInventoryValue,
        avgInventoryItemValue,
        inventoryTurnover,
        inventoryTurnoverRate,
        avgInventoryProfitMargin,

        // Task Analysis
        completedTasks,
        inProgressTasks,
        pendingTasks,
        onHoldTasks,
        taskCompletionRate,

        // Category Analysis
        topCategories,
        activeCategories,

        // Service Analysis
        totalServices,
        serviceRevenue,
        avgServiceValue,

        // Additional Metrics
        totalProfit: netProfit,
        profitMargin: netProfitMargin,
      },
    }

    res.json(reportData)
  } catch (error) {
    console.error("Error generating report:", error)
    res.status(500).json({ error: "Failed to generate report" })
  }
}

module.exports = {
  generateReport,
}
