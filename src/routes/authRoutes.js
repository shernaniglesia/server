const express = require('express');
const {
  signup,
  login,
  sendOTP,
  verifyOTP,
  forgotPassword,
  verifyOTPForgotPassword,
  resetPassword,
} = require ("../controllers/authController");

const router = express.Router();

router.post("/signup", signup);
router.post("/login", login);
router.post("/sendOTP", sendOTP);
router.post("/verifyOTP", verifyOTP);
router.post("/forgotPassword", forgotPassword);
router.post("/verifyOTPForgotPassword", verifyOTPForgotPassword);
router.post("/resetPassword", resetPassword);

module.exports = router;