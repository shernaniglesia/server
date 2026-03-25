const jwt = require("jsonwebtoken");
const bcrypt = require("bcryptjs");
const { pool } = require("../../db");
const transporter = require("../config/mailer");
require("dotenv").config();

const OTP_EXP_MINUTES = 5;

/* =======================================================
   HELPERS
======================================================= */

const tableMap = {
  admin: "admin",
  instructor: "instructor",
  student: "student",
};

function generateToken(user) {
  return jwt.sign(
    {
      user_id: user.user_id,
      user_name: user.user_name,
      user_email: user.user_email,
      user_role: user.user_role,
    },
    process.env.JWT_ACCESS_SECRET,
    { expiresIn: "1d" }
  );
}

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

async function generateAndSendOTP(email) {

  await pool.query(
    `UPDATE otp_verifications SET used=1 WHERE email=?`,
    [email]
  );

  const otp = Math.floor(100000 + Math.random() * 900000).toString();

  await pool.query(`
    INSERT INTO otp_verifications(email,otp_code,expires_at)
    VALUES (?, ?, DATE_ADD(NOW(), INTERVAL ? MINUTE))
  `,[email, otp, OTP_EXP_MINUTES]);

  await transporter.sendMail({
    to: email,
    subject: "CBSUA Verification Code",
    html: `
      <h2>Your Verification Code</h2>
      <h1>${otp}</h1>
      <p>Expires in ${OTP_EXP_MINUTES} minutes</p>
    `
  });
}

/* =======================================================
   LOGIN
======================================================= */

async function login(req,res){
  const { email,password } = req.body;
  
  try{
    const user = await findUserByEmail(email);
    if(!user) return res.status(404).json({message:"User not found"});
    const valid = await bcrypt.compare(password,user.user_password);
    if(!valid) return res.status(401).json({message:"Invalid credentials"});
    if(!user.is_verified){
      await generateAndSendOTP(email);

      return res.json({
        requireOTP:true,
        email,
        message:"Account not verified. OTP sent."
      });
    }

    const token = generateToken(user);
    res.json({ accessToken:token, role:user.user_role });

  }catch(err){
    console.error(err);
    res.status(500).json({message:"Login failed"});
  }
}

/* =======================================================
   SIGNUP
======================================================= */

async function signup(req,res){
  const { name,email,password,role } = req.body;

  if(!email.endsWith("@cbsua.edu.ph"))
    return res.status(400).json({message:"CBSUA email required"});

  try{
    const userEmail = await findUserByEmail(email);
    if(userEmail) return res.status(404).json({message:"Email already registered"});

    const hashed = await bcrypt.hash(password,10);

    await pool.query(`
      INSERT INTO ${table}
      (${table}_name, ${table}_email, ${table}_password, is_verified)
      VALUES (?,?,?,0)
    `,[name,email,hashed]);

    await generateAndSendOTP(email);

    res.json({
      requireOTP:true,
      email,
      message:"Account created. OTP sent."
    });

  }catch(err){
    console.error(err);
    res.status(500).json({message:"Signup failed"});
  }
}

/* =======================================================
   SEND OTP (Manual resend)
======================================================= */

async function sendOTP(req,res){
  const { email } = req.body;

  try{
    await generateAndSendOTP(email);
    res.json({message:"OTP resent"});
  }catch(err){
    console.error(err);
    res.status(500).json({message:"OTP send failed"});
  }
}

/* =======================================================
   VERIFY OTP
======================================================= */

async function verifyOTP(req,res){
  const { email, otp } = req.body;

  try{
    const [rows] = await pool.query(`
      SELECT * FROM otp_verifications
      WHERE email=? AND otp_code=? AND used=0
      ORDER BY created_at DESC
      LIMIT 1
    `,[email,otp]);

    if(!rows.length)
      return res.status(400).json({message:"Invalid OTP"});

    const record = rows[0];

    if(new Date(record.expires_at) < new Date())
      return res.status(400).json({message:"OTP expired"});

    // mark used
    await pool.query(
      `UPDATE otp_verifications SET used=1 WHERE otp_id=?`,
      [record.otp_id]
    );

    // mark account verified
    const user = await findUserByEmail(email);
    const table = tableMap[user.user_role];

    await pool.query(`
      UPDATE ${table}
      SET is_verified=1
      WHERE ${table}_email=?
    `,[email]);

    const token = generateToken(user);

    res.json({
      success:true,
      accessToken:token,
      role:user.user_role
    });

  }catch(err){
    console.error(err);
    res.status(500).json({message:"OTP verification failed"});
  }
}

/* =======================================================
   FORGOT PASSWORD
======================================================= */

async function forgotPassword(req,res){
  const { email } = req.body;

  try{
    const user = await findUserByEmail(email);
    if(!user) return res.status(404).json({message:"User not found"});

    await generateAndSendOTP(email);

    res.json({
      requireOTP:true,
      email,
      message:"OTP sent for password reset"
    });

  }catch(err){
    console.error(err);
    res.status(500).json({message:"OTP send failed"});
  }
}

/* =======================================================
   VERIFY OTP FORGOT PASSWORD
======================================================= */

async function verifyOTPForgotPassword(req,res){
  const { email, otp } = req.body;

  try{
    const [rows] = await pool.query(`
      SELECT * FROM otp_verifications
      WHERE email=? AND otp_code=? AND used=0
      ORDER BY created_at DESC
      LIMIT 1
    `,[email,otp]);

    if(!rows.length)
      return res.status(400).json({message:"Invalid OTP"});

    const record = rows[0];

    if(new Date(record.expires_at) < new Date())
      return res.status(400).json({message:"OTP expired"});

    // mark used
    await pool.query(
      `UPDATE otp_verifications SET used=1 WHERE otp_id=?`,
      [record.otp_id]
    );

    // mark account verified
    const user = await findUserByEmail(email);
    const table = tableMap[user.user_role];

    await pool.query(`
      UPDATE ${table}
      SET is_verified=1
      WHERE ${table}_email=?
    `,[email]);

    const resetToken = jwt.sign(
      { email:user.user_email, role:user.user_role },
      process.env.JWT_SECRET,
      { expiresIn:"10m" }
    );

    return res.json({
      success:true,
      resetToken
    });

  }catch(err){
    console.error(err);
    res.status(500).json({message:"OTP verification failed"});
  }
}

/* =======================================================
   RESET PASSWORD
======================================================= */

async function resetPassword(req, res) {
    const { token, newPassword } = req.body;

    if (!token || !newPassword)
        return res.status(400).json({ message: "Missing token or password" });

    try {
        // Verify token
        const decoded = jwt.verify(token, process.env.JWT_SECRET);
        const { email, role } = decoded;

        const hashed = await bcrypt.hash(newPassword, 10);

        await pool.query(
            `UPDATE ${role} SET ${role}_password=? WHERE ${role}_email=?`,
            [hashed, email]
        );

        return res.json({ message: "Password reset successful" });

    } catch (err) {
        return res.status(400).json({ message: "Invalid or expired token" });
    }
}



module.exports = {
  login,
  signup,
  sendOTP,
  verifyOTP,
  forgotPassword,
  verifyOTPForgotPassword,
  resetPassword
};