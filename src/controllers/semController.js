const { pool } = require('../../db');

// Get active semester
async function getActiveSem(_req, res) {
  try {
    const [rows] = await pool.query(
      'SELECT sem_id, sem_semester, sem_school_year, sem_start_date, sem_end_date, sem_active FROM sem WHERE sem_active = 1 LIMIT 1'
    );

    if (!rows.length) {
      return res.status(404).json({ message: 'No active semester.' });
    }

    res.json(rows[0]);
  } catch (err) {
    console.error('Error fetching active semester:', err);
    res.status(500).json({ message: 'Error fetching active semester.' });
  }
}

// List all semesters
async function listSem(_req, res) {
  try {
    const [rows] = await pool.query(
      'SELECT * FROM sem ORDER BY sem_active DESC'
    );
    res.json(rows);
  } catch (e) {
    console.error(e);
    res.status(500).json({ message: 'Error fetching semesters.' });
  }
}

// Delete semester
async function deleteSem(req, res) {
  try {
    if (req.query.ids) {
      const ids = req.query.ids.split(',').map(Number).filter(Boolean);
      if (!ids.length) return res.status(400).json({ message: 'Invalid ids' });
      await pool.query('DELETE FROM sem WHERE sem_id IN (?)', [ids]);
      return res.json({ message: `${ids.length} semester(s) deleted successfully` });
    }

    res.json({ message: 'Semester deleted successfully' });
  } catch (e) {
    if (e.code === "ER_ROW_IS_REFERENCED_2") {
        return res.status(400).json({
            message: "Cannot delete this semester because its data is being used."
        });
    }
    res.status(500).json({ success: false, message: "Server error" });
  }
}

// Set active semester
async function setActiveSem(req, res) {
  try {
    const { id } = req.params;
    //Deactivate all
    await pool.query('UPDATE sem SET sem_active = 0');

    //Activate selected one
    await pool.query('UPDATE sem SET sem_active = 1 WHERE sem_id = ?', [id]);

    res.json({ message: 'Active semester updated successfully' });
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: 'Error setting active semester' });
  }
}

// Create new semester
async function createSem(req, res) {
  try {
    const { semester, schoolYear, startDate, endDate } = req.body;
    if (!semester || !schoolYear || !startDate || !endDate) {
      return res.status(400).json({ message: 'Missing fields' });
    }

    const [result] = await pool.query(
      `INSERT INTO sem (sem_semester, sem_school_year, sem_start_date, sem_end_date, sem_active)
       VALUES (?, ?, ?, ?, 0)`,
      [semester, schoolYear, startDate, endDate]
    );

    res.json({ message: 'Semester created successfully', semester_id: result.insertId });
  } catch (err) {
    console.error('Error creating semester:', err);
    res.status(500).json({ message: 'Error creating semester' });
  }
}

// Update semester
async function updateSem(req, res) {
  try {
    const { id } = req.params;
    const { semester, schoolYear, startDate, endDate } = req.body;
    await pool.query(
      'UPDATE sem SET sem_semester=?, sem_school_year=?, sem_start_date=?, sem_end_date=? WHERE sem_id=?',
      [semester, schoolYear, startDate, endDate, id]
    );

    res.json({ message: 'Semester updated successfully' });
  } catch (e) {
    console.error(e);
    res.status(500).json({ message: 'Error updating semester' });
  }
}

module.exports = {
  getActiveSem, listSem, deleteSem, setActiveSem, createSem, updateSem
};