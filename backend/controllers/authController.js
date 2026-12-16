const { signToken, verifyPassword, hashPassword } = require("../utils/auth");
const { db } = require("../config/db");

exports.register = async (req, res) => {
  res.status(403).json({
    message: "Registration is disabled. Use the assigned login credentials."
  });
};

exports.login = async (req, res) => {
  try {
    const { email, password, role } = req.body;

    if (!email || !password) {
      return res.status(400).json({ message: "Email and password are required" });
    }

    // Query the database for the user
    const user = db.prepare("SELECT * FROM users WHERE email = ?").get(email.toLowerCase());

    // Verify user exists and password hash is valid
    if (!user || !verifyPassword(password, user.password)) {
      return res.status(401).json({ message: "Invalid email or password" });
    }

    if (user.role !== "admin") {
      return res.status(403).json({ message: "Access restricted to Admin accounts only" });
    }

    if (role && user.role !== role) {
      return res.status(403).json({ message: `This account is registered as ${user.role}` });
    }

    const token = signToken({ id: user.id, role: user.role });

    res.json({
      token,
      user: {
        id: user.id,
        name: user.name,
        email: user.email,
        role: user.role
      }
    });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
};

exports.changePassword = async (req, res) => {
  try {
    const { currentPassword, newPassword } = req.body;

    if (!currentPassword || !newPassword) {
      return res.status(400).json({ message: "Current and new password are required" });
    }

    if (String(newPassword).length < 6) {
      return res.status(400).json({ message: "New password must be at least 6 characters" });
    }

    const user = db.prepare("SELECT * FROM users WHERE id = ?").get(req.user.id);
    if (!user || !verifyPassword(currentPassword, user.password)) {
      return res.status(401).json({ message: "Current password is incorrect" });
    }

    db.prepare("UPDATE users SET password = ?, updatedAt = CURRENT_TIMESTAMP WHERE id = ?")
      .run(hashPassword(newPassword), user.id);

    res.json({ message: "Admin password updated successfully." });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
};
