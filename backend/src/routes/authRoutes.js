const express = require("express");
const {
  login,
  getCurrentUser,
  forgotPassword,
  verifyResetCode,
  resetPassword,
} = require("../controllers/authController");

const router = express.Router();

router.post("/login", login);
router.get("/me", getCurrentUser);
router.post("/forgot-password", forgotPassword);
router.post("/verify-code", verifyResetCode);
router.post("/reset-password", resetPassword);

module.exports = router;
