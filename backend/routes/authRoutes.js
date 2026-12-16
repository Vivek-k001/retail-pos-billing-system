const router = require("express").Router();
const { register, login, changePassword } = require("../controllers/authController");
const { auth, requireRole } = require("../middleware/authMiddleware");

router.post("/register", register);
router.post("/login", login);
router.put("/change-password", auth, requireRole("admin"), changePassword);

module.exports = router;