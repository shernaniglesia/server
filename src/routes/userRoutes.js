const express = require('express');
const {
  listUsers,
  createUser,
  updateUser,
  getInstructors,
  resetPassword
} = require('../controllers/userController');

const router = express.Router();

router.get('/', listUsers);
router.post('/', createUser);
router.put('/:role/:id', updateUser);
router.get("/instructors", getInstructors);
router.put('/reset-password/:role/:id', resetPassword);

module.exports = router;