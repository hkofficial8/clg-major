const express = require('express');
const { protect } = require('../middlewares/authMiddleware');
const categorizationController = require('../controllers/categorizationController');

const router = express.Router();

router.use(protect);

router.get('/:userId/summary', categorizationController.getSummary);
router.get('/:userId/transactions/:category', categorizationController.getTransactionsByCategory);
router.post('/:userId/budget', categorizationController.postBudget);

module.exports = router;
