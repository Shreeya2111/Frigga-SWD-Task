// Routes mounted under /api/bugs
const express = require('express');
const controller = require('../controllers/bugController');
const { validateId, validateBody, validateFilters } = require('../middleware/validate');

const router = express.Router();

router.post('/', validateBody, controller.createBug);
router.get('/', validateFilters, controller.listBugs);
router.get('/:id', validateId, controller.getBug);
router.get('/:id/similar', validateId, controller.similarBugs);
router.patch('/:id', validateId, validateBody, controller.updateBug);
router.delete('/:id', validateId, controller.deleteBug);

module.exports = router;
