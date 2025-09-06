const User = require("../models/User");
const bcrypt = require("bcryptjs");
const jwt = require("jsonwebtoken");
const dotenv = require("dotenv");
dotenv.config();

const JWT_SECRET = process.env.JWT_SECRET || "secretkey";

exports.register = async (req, res) => {
  try {
    const { name, email, password, role } = req.body;
    const hashedPassword = await bcrypt.hash(password, 10);
    const user = await User.create({
      name,
      email,
      password: hashedPassword,
      role,
    });
    res.status(201).json({
      message: "User registered successfully",
      user: {
        id: user.id,
        name: user.name,
        email: user.email,
        role: user.role,
      },
    });
  } catch (err) {
    if (err.name === "SequelizeUniqueConstraintError") {
      return res.status(400).json({ message: "Email already exists" });
    }
    res
      .status(500)
      .json({ message: "Registration failed", error: err.message });
  }
};

exports.login = async (req, res) => {
  try {
    const { email, password } = req.body;
    const user = await User.findOne({ where: { email } });
    console.log(
      "LOGIN DEBUG: input=",
      email,
      " user=",
      user ? user.toJSON() : null
    );

    if (!user)
      return res.status(400).json({ message: "Invalid email or password" });

    const isMatch = await bcrypt.compare(password, user.password);
    console.log("COMPARE DEBUG:", {
      input: password,
      hash: user.password,
      result: isMatch,
    });

    if (!isMatch)
      return res.status(400).json({ message: "Invalid email or password" });

    const token = jwt.sign({ id: user.id, role: user.role }, JWT_SECRET, {
      expiresIn: "1d",
    });
    res.json({
      token,
      user: {
        id: user.id,
        name: user.name,
        email: user.email,
        role: user.role,
      },
    });
  } catch (err) {
    res.status(500).json({ message: "Login failed", error: err.message });
  }
};

exports.listAdmins = async (req, res) => {
  try {
    const admins = await User.findAll({ where: { role: "admin" } });
    res.json({ admins });
  } catch (err) {
    res
      .status(500)
      .json({ message: "Gagal mengambil data admin", error: err.message });
  }
};

exports.listUsersRaw = async (req, res) => {
  try {
    const users = await User.findAll({
      attributes: ["id", "name", "email", "password", "role"],
    });
    console.log("USERS RAW:", JSON.stringify(users, null, 2));
    res.json({ users });
  } catch (err) {
    res
      .status(500)
      .json({ message: "Gagal mengambil data user", error: err.message });
  }
};

exports.deleteUserByEmail = async (req, res) => {
  try {
    const { email } = req.body;
    const deleted = await User.destroy({ where: { email } });
    if (deleted) {
      res.json({ message: `User dengan email ${email} berhasil dihapus.` });
    } else {
      res
        .status(404)
        .json({ message: `User dengan email ${email} tidak ditemukan.` });
    }
  } catch (err) {
    res
      .status(500)
      .json({ message: "Gagal menghapus user", error: err.message });
  }
};
