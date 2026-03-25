const express = require('express');
const {
  getActiveSem, listSem, deleteSem, setActiveSem, createSem, updateSem
} = require('../controllers/semController');

const router = express.Router();

router.get('/active', getActiveSem);
router.get('/', listSem);
router.delete('/', deleteSem);
router.put('/:id/setActive', setActiveSem);
router.post('/', createSem);
router.put('/:id', updateSem);

module.exports = router;
