const User = require("../models/User")
const jwt = require("jsonwebtoken")
const { validationResult } = require("express-validator")

const validatePassword = (password) => {
  const minLength = 8
  const hasUpperCase = /[A-Z]/.test(password)
  const hasLowerCase = /[a-z]/.test(password)
  const hasSpecialChar = /[!@#$%^&*(),.?":{}|<>]/.test(password)

  if (password.length < minLength) {
    return "Password must be at least 8 characters long"
  }
  if (!hasUpperCase) {
    return "Password must contain at least one uppercase letter"
  }
  if (!hasLowerCase) {
    return "Password must contain at least one lowercase letter"
  }
  if (!hasSpecialChar) {
    return "Password must contain at least one special character"
  }
  return null
}


const validateEmail = (email) => {
  const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/
  if (!emailRegex.test(email)) {
    return "Please enter a valid email address"
  }
  return null
}
// validateEmail(email): This function validates if a given string is a well-formed email address using a 
// regular expression. It returns an error message if the email is invalid, otherwise null.

const validatePhone = (phone) => {
  const phoneRegex = /^[0-9]{10}$/
  if (!phoneRegex.test(phone)) {
    return "Phone number must be exactly 10 digits"
  }
  return null
}
// validatePhone(phone): This function validates if a given string is a 10-digit phone number using a regular 
// expression. It returns an error message if the phone number is invalid, otherwise null

const generateToken = (userId) => {
  return jwt.sign({ userId }, process.env.JWT_SECRET, { expiresIn: "7d" })
}
// generateToken(userId): This function creates a JSON Web Token (JWT) for a given userId, signing it 
// with a secret key and setting an expiration time of 7 days. This token is used for user authentication.

const registerSuperAdmin = async (req, res) => {
  try {
    const errors = validationResult(req)
    if (!errors.isEmpty()) {
      return res.status(400).json({ errors: errors.array() })
    }

    const { name, email, password, role, phone, address } = req.body

    // Custom validations
    const passwordError = validatePassword(password)
    if (passwordError) {
      return res.status(400).json({ message: passwordError })
    }

    const emailError = validateEmail(email)
    if (emailError) {
      return res.status(400).json({ message: emailError })
    }

    const phoneError = validatePhone(phone)
    if (phoneError) {
      return res.status(400).json({ message: phoneError })
    }

    if (!address || address.trim().length === 0) {
      return res.status(400).json({ message: "Address is required" })
    }

    // Check if any SuperAdmin already exists
    const existingSuperAdmin = await User.findOne({ role: "SuperAdmin" })
    if (existingSuperAdmin) {
      return res.status(400).json({
        message: "SuperAdmin already exists. Please login or contact existing SuperAdmin to create your account.",
      })
    }

    // Check if user already exists
    const existingUser = await User.findOne({ email })
    if (existingUser) {
      return res.status(400).json({ message: "User already exists with this email" })
    }

    const user = new User({
      name,
      email,
      password,
      role,
      phone,
      address,
    })

    await user.save()

    const token = generateToken(user._id)

    res.status(201).json({
      message: "SuperAdmin created successfully",
      token,
      user: {
        id: user._id,
        name: user.name,
        email: user.email,
        role: user.role,
      },
    })
  } catch (error) {
    console.error(error)
    res.status(500).json({ message: "Server error" })
  }
}
// It first validates the input using express-validator and custom validation functions (validatePassword, validateEmail, validatePhone).
// It checks if a "SuperAdmin" already exists in the database to ensure only one SuperAdmin account is created.
// It also checks if a user with the provided email already exists.
// If all checks pass, it creates a new "SuperAdmin" user, saves them to the database, generates a JWT, and sends a success response.

const register = async (req, res) => {
  try {
    const errors = validationResult(req)
    if (!errors.isEmpty()) {
      return res.status(400).json({ errors: errors.array() })
    }

    const { name, email, password, role, phone, address } = req.body

    // Custom validations
    const passwordError = validatePassword(password)
    if (passwordError) {
      return res.status(400).json({ message: passwordError })
    }

    const emailError = validateEmail(email)
    if (emailError) {
      return res.status(400).json({ message: emailError })
    }

    const phoneError = validatePhone(phone)
    if (phoneError) {
      return res.status(400).json({ message: phoneError })
    }

    if (!address || address.trim().length === 0) {
      return res.status(400).json({ message: "Address is required" })
    }

    // Check if user already exists
    const existingUser = await User.findOne({ email })
    if (existingUser) {
      return res.status(400).json({ message: "User already exists" })
    }

    // Only SuperAdmin can create users
    if (req.user && req.user.role !== "SuperAdmin") {
      return res.status(403).json({ message: "Only SuperAdmin can create users" })
    }

    const user = new User({
      name,
      email,
      password,
      role,
      phone,
      address,
      createdBy: req.user ? req.user._id : null,
    })

    await user.save()

    const token = generateToken(user._id)

    res.status(201).json({
      message: "User created successfully",
      token,
      user: {
        id: user._id,
        name: user.name,
        email: user.email,
        role: user.role,
      },
    })
  } catch (error) {
    console.error(error)
    res.status(500).json({ message: "Server error" })
  }
}

// This function handles the registration of regular users (not SuperAdmin).
// Similar to registerSuperAdmin, it performs input validation.
// It checks if a user with the provided email already exists.
// Crucially, it verifies that the request is made by an authenticated "SuperAdmin" user (req.user && req.user.role !== "SuperAdmin") before allowing user creation.
// If authorized and validation passes, it creates the new user, saves them, generates a JWT, and sends a success response.

const login = async (req, res) => {
  try {
    const errors = validationResult(req)
    if (!errors.isEmpty()) {
      return res.status(400).json({ errors: errors.array() })
    }

    const { email, password } = req.body

    const user = await User.findOne({ email })
    if (!user) {
      return res.status(400).json({ message: "Invalid credentials" })
    }

    const isMatch = await user.comparePassword(password)
    if (!isMatch) {
      return res.status(400).json({ message: "Invalid credentials" })
    }

    if (!user.isActive) {
      return res.status(400).json({ message: "Account is deactivated" })
    }

    const token = generateToken(user._id)

    res.json({
      message: "Login successful",
      token,
      user: {
        id: user._id,
        name: user.name,
        email: user.email,
        role: user.role,
      },
    })
  } catch (error) {
    console.error(error)
    res.status(500).json({ message: "Server error" })
  }
}
// It validates the email and password provided in the request body.
// It finds the user by email, then compares the provided password with the stored hashed password.
// It also checks if the user's account is active.
// If credentials are valid and the account is active, it generates a JWT and sends it along with user details in the response.


const
  getProfile = async (req, res) => {
    try {
      const user = await User.findById(req.user._id).select("-password")
      res.json(user)
    } catch (error) {
      console.error(error)
      res.status(500).json({ message: "Server error" })
    }
  }

//getProfile(req, res): This function retrieves the profile information of the currently authenticated user.
// It uses the req.user._id (which would be populated by an authentication middleware) to find the user in the database.
// It specifically excludes the password from the returned user object for security.
// It sends the user's profile data in the response.

module.exports = {
  register,
  registerSuperAdmin,
  login,
  getProfile,
}
