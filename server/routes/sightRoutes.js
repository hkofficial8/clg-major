const express = require('express');
const { protect } = require('../middlewares/authMiddleware');
const sightController = require('../controllers/sightController');

const router = express.Router();

router.use(protect);
router.get('/dashboard/:userId', sightController.getDashboard);
router.get('/insights/:userId', sightController.getInsights);

module.exports = router;
