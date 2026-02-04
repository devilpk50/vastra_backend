const express = require('express');
const router = express.Router();
const jwt = require('jsonwebtoken');
const User = require('../models/User');

const JWT_SECRET = process.env.JWT_SECRET || 'your-secret-key';

// Test endpoint to verify database connection (DISABLED FOR PRODUCTION)
// router.get('/test', async (req, res) => {
//   try {
//     const users = await User.find().select('-password');
//     console.log('All users in database:', users);
//     res.json({ ok: true, message: 'Database connection OK', userCount: users.length, users });
//   } catch (err) {
//     console.error('Database error:', err);
//     res.status(500).json({ ok: false, message: 'Database error: ' + err.message });
//   }
// });

// Register
router.post('/register', async (req, res) => {
  try {
    const { name, email, password, phone } = req.body;
    if (!name || !email || !password) {
      return res.status(400).json({ ok: false, message: 'Missing required fields' });
    }
    const existingUser = await User.findOne({ email });
    if (existingUser) {
      return res.status(400).json({ ok: false, message: 'Email already registered' });
    }
    const user = new User({ name, email, password, phone });
    await user.save();
    // console.log('User registered with ID:', user._id);
    const token = jwt.sign({ userId: user._id, email: user.email }, JWT_SECRET, { expiresIn: '7d' });
    res.json({ ok: true, token, userId: user._id, role: user.role });
  } catch (err) {
    console.error('Register error:', err);
    res.status(500).json({ ok: false, message: err.message });
  }
});

// Login
router.post('/login', async (req, res) => {
  try {
    const { email, password } = req.body;
    if (!email || !password) {
      return res.status(400).json({ ok: false, message: 'Email and password required' });
    }
    const user = await User.findOne({ email });
    if (!user || !(await user.comparePassword(password))) {
      return res.status(401).json({ ok: false, message: 'Invalid email or password' });
    }
    // console.log('User logged in with ID:', user._id);
    const token = jwt.sign({ userId: user._id, email: user.email }, JWT_SECRET, { expiresIn: '7d' });
    res.json({ ok: true, token, userId: user._id, name: user.name, role: user.role });
  } catch (err) {
    console.error('Login error:', err);
    res.status(500).json({ ok: false, message: err.message });
  }
});

// Get User Profile
router.get('/user/:id', async (req, res) => {
  try {
    // console.log('Getting user profile for ID:', req.params.id);
    const user = await User.findById(req.params.id).select('-password');
    // console.log('Found user:', user);
    if (!user) {
      return res.status(404).json({ ok: false, message: 'User not found' });
    }
    res.json({ ok: true, user });
  } catch (err) {
    console.error('Error fetching user:', err);
    res.status(500).json({ ok: false, message: err.message });
  }
});

// Update User Profile
router.put('/user/:id', async (req, res) => {
  try {
    const { phone, address, city, zip } = req.body;
    const user = await User.findByIdAndUpdate(
      req.params.id,
      { phone, address, city, zip },
      { new: true }
    ).select('-password');
    
    if (!user) {
      return res.status(404).json({ ok: false, message: 'User not found' });
    }
    res.json({ ok: true, message: 'Profile updated successfully', user });
  } catch (err) {
    res.status(500).json({ ok: false, message: err.message });
  }
});

module.exports = router;
