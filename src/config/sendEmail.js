const nodemailer = require('nodemailer');

const transporter = nodemailer.createTransport(
    {
        secure:true,
        host:'smtp.gmail.com',
        port:465,
        auth:{
            user:'shenanmark.iglesia@cbsua.edu.ph',
            pass:'xcyo drmf pypc quhq'
        },
    });
    
    transporter.sendMail({
        to: 'shernaniglesia@gmail.com',
        subject: 'My Subject',
        html: '<h1>Hi, how are you?<h1>'
    }).then(() => {
        console.log('Email sent');
    }).catch(err => {
        console.error(err);
    });