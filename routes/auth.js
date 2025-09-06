const express = require('express');
const router = express.Router();
const authController = require('../controllers/authController');

router.post('/register', authController.register);
router.post('/login', authController.login);
router.get('/admins', authController.listAdmins);
router.get('/usersraw', authController.listUsersRaw);
router.post('/deletebyemail', authController.deleteUserByEmail);

module.exports = router;