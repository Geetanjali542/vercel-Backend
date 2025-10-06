const express = require("express")
const mongoose = require("mongoose")
const cors = require("cors")
const dotenv = require("dotenv")

// Import routes
const authRoutes = require("./routes/authRoutes")
const userRoutes = require("./routes/userRoutes")
const categoryRoutes = require("./routes/categoryRoutes")
// const partRoutes = require("./routes/partRoutes")
const serviceRoutes = require("./routes/serviceRoutes")
const inventoryRoutes = require("./routes/inventoryRoutes")
const billRoutes = require("./routes/billRoutes")
const supplierRoutes = require("./routes/supplierRoutes")
const supplierPaymentRoutes = require("./routes/supplierPaymentRoutes")
const purchaseOrderRoutes = require("./routes/purchaseOrderRoutes")
const labourCostRoutes = require("./routes/labourCostRoutes")
const taskRoutes = require("./routes/taskRoutes")
const userHistoryRoutes = require("./routes/userHistoryRoutes")
const sparePartsSaleRoutes = require("./routes/sparePartsSaleRoutes")
const reportRoutes = require("./routes/reportRoutes")
const path = require('path'); 




dotenv.config()

const app = express()

// Middleware
app.use(cors())
app.use(express.json())
app.use('/uploads', express.static(path.join(__dirname, 'uploads'))); // New line to add

// Routes
app.use("/api/auth", authRoutes)
app.use("/api/users", userRoutes)
app.use("/api/categories", categoryRoutes)
// app.use("/api/parts", partRoutes)
app.use("/api/services", serviceRoutes)
app.use("/api/inventory", inventoryRoutes)
app.use("/api/bills", billRoutes)
app.use("/api/suppliers", supplierRoutes)
app.use("/api/supplier-payments", supplierPaymentRoutes)
app.use("/api/purchase-orders", purchaseOrderRoutes)
app.use("/api/labour-costs", labourCostRoutes)
app.use("/api/tasks", taskRoutes)
app.use("/api/user-history", userHistoryRoutes)
app.use("/api/spare-parts-sales", sparePartsSaleRoutes)
app.use("/api/reports", reportRoutes)

// MongoDB connection
mongoose
  .connect(process.env.MONGODB_URI || "mongodb://localhost:27017/inventory_billing", {
    useNewUrlParser: true,
    useUnifiedTopology: true,
  })
  .then(() => console.log("MongoDB connected"))
  .catch((err) => console.log(err))

const PORT = process.env.PORT || 5000

app.listen(PORT, () => {
  console.log(`Server running on port ${PORT}`)
})
