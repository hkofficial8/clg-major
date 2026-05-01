const express = require('express');
const { protect } = require('../middlewares/authMiddleware');
const analyticsController = require('../controllers/analyticsController');

const router = express.Router();

router.use(protect);

router.get('/spending/:userId', analyticsController.getSpendingAnalytics);

router.get('/category-summary', analyticsController.getCategorySummary);
router.get('/category-chart', analyticsController.getCategoryChart);
router.get('/monthly-comparison', analyticsController.getMonthlyComparison);
router.get('/tag-insights', analyticsController.getTagInsights);
router.get('/ai-insights', analyticsController.getAiInsights);

module.exports = router;
