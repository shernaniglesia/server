const { pool } = require('../../db');

// List all rooms
async function listRooms(_req, res) {
  try {
    const [rows] = await pool.query(
      'SELECT room_id, room_name FROM room ORDER BY room_name'
    );
    res.json(rows);
  } catch (e) {
    console.error(e);
    res.status(500).json({ message: 'Error fetching rooms' });
  }
}

async function createRoom(req, res) {
  try{
    const { roomName } = req.body;

    if (!roomName) {
      return res.status(400).json({ message: 'Room name is required.' });
    }

    const capitalizeRoomName = roomName.toUpperCase();
    const [result] = await pool.query(
      'INSERT INTO room (room_name) VALUES (?)',
      [capitalizeRoomName]
    );
    res.status(201).json({
      message: 'Room created successfully',
      room_id: result.insertId,
    });
  }catch (err) {
    console.error('Error creating room:', err);
    res.status(500).json({ message: 'Server error' });
  }
}

async function deleteRooms(req, res) {
  try {
    const ids = req.query.ids;
    if (!ids) return res.status(400).json({ message: "No ids provided" });

    const idArray = ids.split(",").map((id) => parseInt(id, 10));
    if (idArray.some(isNaN)) {
      return res.status(400).json({ message: "Invalid IDs" });
    }

    const [result] = await pool.query(
      `DELETE FROM room WHERE room_id IN (${idArray.map(() => "?").join(",")})`,
      idArray
    );

    if (result.affectedRows === 0) {
      return res.status(404).json({ message: "No rooms found" });
    }

    res.json({ message: `${result.affectedRows} room(s) deleted successfully` });
  } catch (e) {
    if (e.code === "ER_ROW_IS_REFERENCED_2") {
        return res.status(400).json({
            message: "Cannot delete this room because its data is being used."
        });
    }
    res.status(500).json({ success: false, message: "Server error" });
  }
}

// Update room
async function updateRoom(req, res) {
  try {
    const { id } = req.params;
    const { roomName } = req.body;
    const [result] = await pool.query(
      'UPDATE room SET room_name=? WHERE room_id=?',
      [roomName, id]
    );
    if (result.affectedRows === 0) return res.status(404).json({ message: 'Room not found' });
    res.json({ message: 'Room updated successfully' });
  } catch (e) {
    console.error(e);
    res.status(500).json({ message: 'Error updating room' });
  }
}

module.exports = {
  listRooms, createRoom, deleteRooms, updateRoom
}; 