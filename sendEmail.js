const nodemailer = require('nodemailer');
require("dotenv").config();
console.log(process.env.EMAIL_USER);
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
    
transporter.sendMail({
    to: 'shernaniglesia@gmail.com',
    subject: 'My Subject',
    html: '<h1>Hi, how are you?<h1>'
}).then(() => {
    console.log('Email sent');
}).catch(err => {
    console.error(err);
});