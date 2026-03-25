const express = require('express');
const { listRooms, createRoom, deleteRooms, updateRoom } = 
require('../controllers/roomController');

const router = express.Router();

router.get('/', listRooms);
router.post('/', createRoom);
router.delete("/", deleteRooms);
router.put('/:id', updateRoom);

module.exports = router;
