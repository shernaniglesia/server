const nodemailer = require("nodemailer");
require("dotenv").config();

const transporter = nodemailer.createTransport(
    {
        secure:true,
        host:'smtp.gmail.com',
        port:465,
        auth:{
            user: process.env.EMAIL_USER,
            pass: process.env.EMAIL_PASS
        },
    }
);

module.exports = transporter;