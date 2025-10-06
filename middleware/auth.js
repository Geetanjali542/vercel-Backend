const jwt = require("jsonwebtoken")
const User = require("../models/User")

const auth = async (req, res, next) => {
  try {
    console.log('Authorization header:', req.header("Authorization")); // DEBUG
    const token = req.header("Authorization")?.replace("Bearer ", "")
        console.log('Extracted token:', token); // DEBUG



    if (!token) {
            console.log('No token provided'); // DEBUG

      return res.status(401).json({ message: "No token, authorization denied" })
    }

    const decoded = jwt.verify(token, process.env.JWT_SECRET)
        console.log('Decoded token:', decoded); // DEBUG

    const user = await User.findById(decoded.userId).select("-password")
        console.log('Found user:', user ? 'Yes' : 'No'); // DEBUG


    if (!user) {
            console.log('User not found for token'); // DEBUG

      return res.status(401).json({ message: "Token is not valid" })
    }

    req.user = user
    next()
  } catch (error) {
        console.log('Auth error:', error.message); // DEBUG

    res.status(401).json({ message: "Token is not valid" })
  }
}

const authorize = (...roles) => {
  return (req, res, next) => {
    if (!roles.includes(req.user.role)) {
      return res.status(403).json({
        message: "Access denied. Insufficient permissions.",
      })
    }
    next()
  }
}

module.exports = { auth, authorize }
