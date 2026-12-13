const express = require('express');
const {
  listApplications,
  getStats,
  createApplication,
  getApplicationById,
  updateApplication,
  deleteApplication,
} = require('../controllers/application.controller');
const { protect } = require('../middleware/auth');
const { validateBody, validateQuery } = require('../middleware/validate');
const {
  createApplicationSchema,
  updateApplicationSchema,
  listApplicationsQuerySchema,
} = require('../validators/application.validator');

const router = express.Router();

// Every application route requires a valid JWT
router.use(protect);

router.get('/', validateQuery(listApplicationsQuerySchema), listApplications);
router.post('/', validateBody(createApplicationSchema), createApplication);

// Define /stats BEFORE /:id so "stats" is never interpreted as an ObjectId
router.get('/stats', getStats);

router.get('/:id', getApplicationById);
router.patch('/:id', validateBody(updateApplicationSchema), updateApplication);
router.delete('/:id', deleteApplication);

module.exports = router;
