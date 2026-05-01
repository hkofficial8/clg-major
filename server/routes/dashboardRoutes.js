const express = require('express');
const { protect } = require('../middlewares/authMiddleware');
const dashboardController = require('../controllers/dashboardController');

const router = express.Router();

router.use(protect);

router.get('/recent-transactions', dashboardController.getRecentTransactions);

module.exports = router;
