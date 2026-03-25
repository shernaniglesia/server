const { pool } = require('../../db');
const bcrypt = require('bcryptjs');

async function findUserByEmail(email) {
  const [rows] = await pool.query(`
    SELECT admin_id AS user_id, admin_name AS user_name, admin_email AS user_email,
           admin_password AS user_password, is_verified, 'admin' AS user_role
    FROM admin WHERE admin_email=?

    UNION

    SELECT instructor_id, instructor_name, instructor_email,
           instructor_password, is_verified, 'instructor'
    FROM instructor WHERE instructor_email=?

    UNION

    SELECT student_id, student_name, student_email,
           student_password, is_verified, 'student'
    FROM student WHERE student_email=?;
  `,[email,email,email]);

  return rows[0];
}

// Helper function to map role → table name
function getTableByRole(role) {
  switch (role) {
    case 'admin':
      return 'admin';
    case 'instructor':
      return 'instructor';
    case 'student':
      return 'student';
    default:
      throw new Error('Invalid role');
  }
}

// Helper: determine which table & columns to use
function getTableAndColumns(role) {
  switch (role) {
    case 'admin':
      return { table: 'admin', idCol: 'admin_id', nameCol: 'admin_name', emailCol: 'admin_email', passCol: 'admin_password' };
    case 'instructor':
      return { table: 'instructor', idCol: 'instructor_id', nameCol: 'instructor_name', emailCol: 'instructor_email', passCol: 'instructor_password' };
    case 'student':
      return { table: 'student', idCol: 'student_id', nameCol: 'student_name', emailCol: 'student_email', passCol: 'student_password' };
    default:
      throw new Error('Invalid role');
  }
}

// List all users from all 3 tables
async function listUsers(_req, res) {
  try {
    const [admins] = await pool.query('SELECT admin_id AS id, admin_name AS name, admin_email AS email, "Admin" AS role FROM admin WHERE is_verified = 1');
    const [instructors] = await pool.query('SELECT instructor_id AS id, instructor_name AS name, instructor_email AS email, "Instructor" AS role FROM instructor WHERE instructor_name != "TBA" AND is_verified = 1');
    const [students] = await pool.query('SELECT student_id AS id, student_name AS name, student_email AS email, "Student" AS role FROM student WHERE is_verified = 1');

    const users = [...admins, ...instructors, ...students];
    res.json(users);
  } catch (e) {
    console.error(e);
    res.status(500).json({ message: 'Error fetching users' });
  }
}

// Create a new user
async function createUser(req, res) {
  try {
    const { name, email, password, role } = req.body;

    if (!name || !email || !password || !role)
      return res.status(400).json({ message: 'Missing fields' });

    if (!email.endsWith("@cbsua.edu.ph"))
      return res.status(400).json({ message: "CBSUA email required" });

    const userEmail = await findUserByEmail(email);
    if(userEmail) return res.status(404).json({message:"Email already registered"});

    const hash = await bcrypt.hash(password, 10);

    let sql = "";
    if (role === "admin") {
      sql = "INSERT INTO admin (admin_name, admin_email, admin_password, is_verified) VALUES (?, ?, ?, 1)";
    } else if (role === "instructor") {
      sql = "INSERT INTO instructor (instructor_name, instructor_email, instructor_password, is_verified) VALUES (?, ?, ?, 1)";
    } else {
      sql = "INSERT INTO student (student_name, student_email, student_password, is_verified) VALUES (?, ?, ?, 1)";
    }

    const [result] = await pool.query(sql, [name, email, hash]);

    res.json({
      message: `${role} added successfully`,
      id: result.insertId
    });

  } catch (e) {
    console.error(e);
    res.status(500).json({ message: "Error adding user" });
  }
}

async function updateUser(req, res) {
  try {
    const { id, role } = req.params; // current role
    const { name, email, newRole } = req.body; // possible new role
    const roles = role.toLowerCase();
    const current = getTableAndColumns(roles);
    const target = newRole ? getTableAndColumns(newRole) : current;

    // const sql = `UPDATE ${current.table} SET ${current.nameCol}=?, ${current.emailCol}=? WHERE ${current.idCol}=?`;
    // await pool.query(sql, [name, email, id]);
    // return res.json({ message: `User updated successfully` });

    //If role stays the same → simple update
    if (!newRole || newRole === roles) {
      const sql = `UPDATE ${current.table} SET ${current.nameCol}=?, ${current.emailCol}=? WHERE ${current.idCol}=?`;
      await pool.query(sql, [name, email, id]);
      return res.json({ message: `User updated successfully` });
    }

    // If role changes → migrate record
    const [rows] = await pool.query(
      `SELECT * FROM ${current.table} WHERE ${current.idCol}=?`,
      [id]
    );
    const oldUser = rows[0];
    if (!oldUser) return res.status(404).json({ message: 'User not found' });

    // Insert into new table
    const insertSQL = `INSERT INTO ${target.table} (${target.nameCol}, ${target.emailCol}, ${target.passCol}, is_verified) VALUES (?, ?, ?, 1)`;
    await pool.query(insertSQL, [name || oldUser[current.nameCol], email || oldUser[current.emailCol], oldUser[current.passCol]]);

    // Delete from old table
    const deleteSQL = `DELETE FROM ${current.table} WHERE ${current.idCol}=?`;
    await pool.query(deleteSQL, [id]);

    res.json({ message: `User updated successfully` });
  } catch (e) {
    console.error(e);
    res.status(500).json({ message: 'Error updating user' });
  }
}

// GET all instructors
async function getInstructors(req, res) {
  try {
    const [rows] = await pool.query("SELECT * FROM instructor ORDER BY instructor_name ASC");
    res.json(rows);
  } catch (err) {
    console.error("Error fetching instructors:", err);
    res.status(500).json({ message: "Server error while fetching instructors" });
  }
};

// Password validation helper
function validatePassword(password) {
    const minLength = 8;
    const hasUpper = /[A-Z]/.test(password);
    const hasLower = /[a-z]/.test(password);
    const hasNumber = /[0-9]/.test(password);

    if (password.length < minLength) return "Password must be at least 8 characters.";
    if (!hasUpper) return "Password must contain at least one uppercase letter.";
    if (!hasLower) return "Password must contain at least one lowercase letter.";
    if (!hasNumber) return "Password must contain at least one number.";

    return null;
}

async function resetPassword(req, res) {
    const { role, id } = req.params;
    const { currentPassword, newPassword } = req.body;

    if (!currentPassword || !newPassword) {
        return res.status(400).json({ message: "All fields are required." });
    }

    try {
      const table = getTableByRole(role);
      const [rows] = await pool.query(`SELECT ${role}_id AS id, ${role}_name AS name, 
        ${role}_password AS userPassword, ${role}_email AS email FROM ${table} WHERE ${role}_id=?`, [id]);

      const user = rows[0];
      if (!user) return res.status(404).json({ message: 'User not found' });

        // Check old password
        const match = await bcrypt.compare(currentPassword, user.userPassword);
        if (!match) {
            return res.status(401).json({ message: "Old password is incorrect." });
        }

        // Validate new password
        const validationError = validatePassword(newPassword);
        if (validationError) {
            return res.status(400).json({ message: validationError });
        }

        // Hash new password
        const hashedPassword = await bcrypt.hash(newPassword, 10);

        // Update password
        await pool.query(
            `UPDATE ${table} SET ${role}_password = ? WHERE ${role}_id = ?`,
            [hashedPassword, id]
        );

        return res.json({ message: "Password updated successfully." });

    } catch (err) {
        console.error("RESET PASSWORD ERROR:", err);
        return res.status(500).json({ message: "Server error." });
    }
}

module.exports = {
  listUsers,
  createUser,
  updateUser,
  getInstructors,
  resetPassword
};