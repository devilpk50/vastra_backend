const express = require('express');
const router = express.Router();
const Order = require('../models/Order');
const Cart = require('../models/Cart');

// Create order from cart
router.post('/:userId/create', async (req, res) => {
  try {
    const { shippingAddress } = req.body;
    
    if (!shippingAddress || !shippingAddress.name || !shippingAddress.phone || 
        !shippingAddress.address || !shippingAddress.city || !shippingAddress.zip) {
      return res.status(400).json({ 
        ok: false, 
        message: 'Shipping address with all fields (name, phone, address, city, zip) is required' 
      });
    }

    // Get user's cart
    const cart = await Cart.findOne({ userId: req.params.userId }).populate('items.productId');
    if (!cart || !cart.items || cart.items.length === 0) {
      return res.status(400).json({ ok: false, message: 'Cart is empty' });
    }

    // Calculate totals
    let subtotal = 0;
    const orderItems = cart.items.map(item => {
      const product = item.productId;
      if (!product) {
        throw new Error('Product not found');
      }
      const itemTotal = product.price * item.quantity;
      subtotal += itemTotal;
      return {
        productId: product._id,
        quantity: item.quantity,
        price: product.price
      };
    });

    const delivery = 50;
    const total = subtotal + delivery;

    // Create order
    const order = new Order({
      userId: req.params.userId,
      items: orderItems,
      subtotal,
      delivery,
      total,
      paymentMethod: 'cash_on_delivery',
      status: 'pending',
      shippingAddress
    });

    await order.save();

    // Clear cart after order creation
    cart.items = [];
    cart.updatedAt = new Date();
    await cart.save();

    const populatedOrder = await Order.findById(order._id)
      .populate('userId', 'name email')
      .populate('items.productId');

    res.json({ ok: true, order: populatedOrder });
  } catch (err) {
    res.status(500).json({ ok: false, message: err.message });
  }
});

// Get user's orders
router.get('/:userId', async (req, res) => {
  try {
    const orders = await Order.find({ userId: req.params.userId })
      .populate('items.productId')
      .sort({ createdAt: -1 });
    res.json({ ok: true, orders });
  } catch (err) {
    res.status(500).json({ ok: false, message: err.message });
  }
});

// Get single order
router.get('/:userId/:orderId', async (req, res) => {
  try {
    const order = await Order.findOne({ 
      _id: req.params.orderId, 
      userId: req.params.userId 
    })
      .populate('items.productId')
      .populate('userId', 'name email');
    
    if (!order) {
      return res.status(404).json({ ok: false, message: 'Order not found' });
    }
    
    res.json({ ok: true, order });
  } catch (err) {
    res.status(500).json({ ok: false, message: err.message });
  }
});

module.exports = router;
