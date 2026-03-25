const { pool } = require('../../db');

// Get all year & sections
  async function getYearSection (req, res) {
  try {
    const [rows] = await pool.query("SELECT * FROM year_section ORDER BY year_section_name ASC");
    res.json(rows);
  } catch (err) {
    console.error("Error fetching year sections:", err);
    res.status(500).json({ message: "Server error while fetching year sections" });
  }
};

// Create new year & section
  async function createYearSection (req, res) {
  try {
    const { yearSectionName } = req.body;
    if (!yearSectionName) {
      return res.status(400).json({ message: "Year & Section name is required" });
    }
     const capitalizeYearSection = yearSectionName.toUpperCase();
    await pool.query("INSERT INTO year_section (year_section_name) VALUES (?)", [capitalizeYearSection]);
    res.json({ message: "Year & Section added successfully" });
  } catch (err) {
    console.error("Error creating year section:", err);
    res.status(500).json({ message: "Server error while creating year section" });
  }
};

// Update year & section
  async function updateYearSection (req, res) {
  try {
    const { id } = req.params;
    const { yearSectionName } = req.body;
    if (!yearSectionName) {
      return res.status(400).json({ message: "Year & Section name is required" });
    }

    const [result] = await pool.query(
      "UPDATE year_section SET year_section_name = ? WHERE year_section_id = ?",
      [yearSectionName, id]
    );

    if (result.affectedRows === 0) {
      return res.status(404).json({ message: "Year & Section not found" });
    }

    res.json({ message: "Year & Section updated successfully" });
  } catch (err) {
    console.error("Error updating year section:", err);
    res.status(500).json({ message: "Server error while updating year section" });
  }
};

// Delete section
  async function deleteYearSection (req, res) {
  try {
    const { ids } = req.query;
    if (!ids) {
      return res.status(400).json({ message: "No IDs provided" });
    }

    const idArray = ids.split(",").map((id) => parseInt(id, 10));
    await pool.query("DELETE FROM year_section WHERE year_section_id IN (?)", [idArray]);

    res.json({ message: "Year & Section(s) deleted successfully" });
  } catch (e) {
    if (e.code === "ER_ROW_IS_REFERENCED_2") {
        return res.status(400).json({
            message: "Cannot delete this room because its data is being used."
        });
    }
    res.status(500).json({ success: false, message: "Server error" });
  }
};

module.exports = {
  getYearSection,
  createYearSection,
  updateYearSection,
  deleteYearSection
};