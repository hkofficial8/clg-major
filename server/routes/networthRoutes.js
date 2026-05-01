const express = require('express');
const networthController = require('../controllers/networthController');
const { protect } = require('../middlewares/authMiddleware');

const router = express.Router();

// All net worth routes require authentication but NOT Gmail connection
router.use(protect);

router.get('/', networthController.getNetWorth);
router.get('/history', networthController.getNetWorthHistory);

module.exports = router;
