const express = require('express');
const authController = require('../controllers/auth.controller');
const { requireAuth, requireGuest, requireJson } = require('../middlewares/auth.middleware');
const { requireAllowedOrigin } = require('../middlewares/origin.middleware');

const router = express.Router();

router.post('/auth/signup', requireAllowedOrigin, requireJson, requireGuest, authController.signup);
router.post('/auth/login', requireAllowedOrigin, requireJson, requireGuest, authController.login);
router.post('/auth/logout', requireAllowedOrigin, requireAuth, authController.logout);
router.get('/me', requireAuth, authController.getMe);

module.exports = router;
