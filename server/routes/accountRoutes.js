const express = require('express');
const accountController = require('../controllers/accountController');
const { protect } = require('../middlewares/authMiddleware');
const { validate } = require('../middlewares/validateMiddleware');
const { accountCreateSchema, accountUpdateSchema } = require('../validators/accountValidator');

const router = express.Router();

// All account routes require authentication but NOT Gmail connection
router.use(protect);

router.get('/onboarding-status', accountController.getOnboardingStatus);

router.post('/', validate(accountCreateSchema), accountController.createAccount);
router.get('/', accountController.getAccounts);
router.put('/:id', validate(accountUpdateSchema), accountController.updateAccount);
router.delete('/:id', accountController.deactivateAccount);

module.exports = router;
