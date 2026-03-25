const { pool } = require('../../db');

// Get all subjects
 async function getSubject (req, res) {
  try {
    const [rows] = await pool.query("SELECT * FROM subject ORDER BY subject_code ASC");
    res.json(rows);
  } catch (err) {
    console.error("Error fetching subjects:", err);
    res.status(500).json({ message: "Server error fetching subjects" });
  }
};

// Create new subject
 async function createSubject (req, res) {
  const { subjectCode } = req.body;
  if (!subjectCode ) {
    return res.status(400).json({ message: "Subject code is required" });
  }

  const capitalizeSubjectCode = subjectCode.toUpperCase();
  try {
    const [result] = await pool.query(
      "INSERT INTO subject (subject_code) VALUES (?)",
      [capitalizeSubjectCode]
    );
    res.status(201).json({ message: "Subject added successfully", subject_id: result.insertId });
  } catch (err) {
    console.error("Error adding subject:", err);
    res.status(500).json({ message: "Server error adding subject" });
  }
};

// Update subject
 async function updateSubject (req, res) {
  const { id } = req.params;
  const { subjectCode } = req.body;
  if (!subjectCode) {
    return res.status(400).json({ message: "Subject code is required" });
  }
  try {
    const [result] = await pool.query(
      "UPDATE subject SET subject_code = ? WHERE subject_id = ?",
      [subjectCode, id]
    );
    if (result.affectedRows === 0) {
      return res.status(404).json({ message: "Subject not found" });
    }
    res.json({ message: "Subject updated successfully" });
  } catch (err) {
    console.error("Error updating subject:", err);
    res.status(500).json({ message: "Server error updating subject" });
  }
};

// Delete subjects
 async function deleteSubject (req, res) {
  const { ids } = req.query;
  if (!ids) {
    return res.status(400).json({ message: "No subject IDs provided" });
  }
  const idsArray = ids.split(",").map((id) => parseInt(id));
  try {
    const [result] = await pool.query("DELETE FROM subject WHERE subject_id IN (?)", [idsArray]);
    if (result.affectedRows === 0) {
      return res.status(404).json({ message: "No subjects deleted" });
    }
    res.json({ message: `Deleted ${result.affectedRows} subject(s)` });
  } catch (e) {
    if (e.code === "ER_ROW_IS_REFERENCED_2") {
        return res.status(400).json({
            message: "Cannot delete this subject because its data is being used."
        });
    }
    res.status(500).json({ success: false, message: "Server error" });
  }
};

module.exports = {
  getSubject,
  createSubject,
  updateSubject,
  deleteSubject
};