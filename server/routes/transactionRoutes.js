const express = require('express');

const txnController = require('../controllers/transactionController');
const groupController = require('../controllers/groupController');
const splitController = require('../controllers/splitController');
const { protect } = require('../middlewares/authMiddleware');
const { requireGmailConnected } = require('../middlewares/gmailGateMiddleware');
const { validate } = require('../middlewares/validateMiddleware');
const {
  transactionSchema,
  transactionUpdateSchema,
  groupSchema,
  splitSchema,
  linkTransactionSchema,
} = require('../validators/transactionValidator');

const router = express.Router();

router.use(protect);
router.use(requireGmailConnected);

router.get('/', txnController.getTransactions);
router.post('/', validate(transactionSchema), txnController.createTransaction);
router.put('/:id', validate(transactionUpdateSchema), txnController.updateTransaction);
router.post('/:id/link', validate(linkTransactionSchema), txnController.linkTransaction);
router.delete('/:id', txnController.deleteTransaction);

router.get('/summary', txnController.getSummary);
router.get('/monthly-net', txnController.getMonthlyNet);
router.get('/categories', txnController.getCategoryBreakdown);

router.get('/groups', groupController.getGroups);
router.post('/groups', validate(groupSchema), groupController.createGroup);
router.delete('/groups/:id', groupController.deleteGroup);

router.get('/:id/splits', splitController.getSplits);
router.post('/:id/splits', validate(splitSchema), splitController.createSplits);

router.get('/:id', txnController.getTransaction);

module.exports = router;
