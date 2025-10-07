const express = require('express');
const router = express.Router();
const authController = require('../controllers/authController');
const authMiddleware = require('../middleware/auth');
const { registerValidation, loginValidation, otpValidation } = require('../middleware/validators');

// Public routes
router.post('/register', registerValidation, authController.register);
// Change line 8 from:

// To:
router.post('/registerbyadmin',  authController.registerByAdmin);

// Add these new routes
router.get('/admins', authMiddleware, authController.getAllAdmins);
router.put('/admin/:id/status', authMiddleware, authController.updateAdminStatus);
router.post('/send-otp', loginValidation, authController.sendOtp);
router.post('/verify-otp', otpValidation, authController.verifyOtp);
router.post('/login', loginValidation, authController.login);
router.post('/logout', authController.logout);
router.put('/admin/:id', authMiddleware, authController.updateAdmin);
// Protected routes - require authentication
router.get('/me', authMiddleware, authController.getCurrentUser);

router.get('/profile', authMiddleware, authController.getProfile);
//anchor
router.get('/anchors', authMiddleware, authController.getAllAnchors);

//user summary
router.get('/user-summary',  authController.getUserSummary);
//router.post('/anchors', authMiddleware, authController.createAnchor);
//router.put('/anchors/:id', authMiddleware, authController.updateAnchor);
//router.delete('/anchors/:id', authMiddleware, authController.deleteAnchor);

module.exports = router;