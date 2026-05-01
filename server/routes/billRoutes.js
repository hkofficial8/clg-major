const express = require('express');

const billController = require('../controllers/billController');
const { protect } = require('../middlewares/authMiddleware');
const { validate } = require('../middlewares/validateMiddleware');
const {
  billSchema,
  billUpdateSchema,
  billPaySchema,
  billStatusSchema,
} = require('../validators/billValidator');

const router = express.Router();

// Bills are manually managed — no Gmail connection required.
router.use(protect);

router.post('/', validate(billSchema), billController.createBill);
router.get('/', billController.getBills);
router.get('/calendar', billController.getCalendar);
router.put('/:id/status', validate(billStatusSchema), billController.updateBillStatus);
router.put('/:id', validate(billUpdateSchema), billController.updateBill);
router.post('/:id/pay', validate(billPaySchema), billController.payBill);
router.get('/:id/logs', billController.getBillLogs);

module.exports = router;
