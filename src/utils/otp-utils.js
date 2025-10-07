const axios = require('axios');  // Add Axios to make HTTP requests
const nodemailer = require('nodemailer'); // Add Nodemailer for email sending

// Generate a 6-digit OTP
function generateOtp() {
  return Math.floor(100000 + Math.random() * 900000).toString();
}

const transporter = nodemailer.createTransport({
  service: 'gmail',
  auth: {
    user: process.env.EMAIL_USER,
    pass: process.env.EMAIL_PASSWORD
  }
});

// Send OTP via email using Nodemailer
async function sendOtpEmail(email, otp) {
  try {
    console.log(`Sending OTP ${otp} to email: ${email}`);
    
    // Email options
    const mailOptions = {
      from: 'pugazhenthi27s@gmail.com',
      to: email,
      subject: 'Your OTP for Zeal Travels',
      text: `Your OTP is: ${otp}. It will expire in 10 minutes.`,
      html: `<p>Your OTP is: <strong>${otp}</strong>. It will expire in 10 minutes.</p>`
    };
    
    // Send email
    const info = await transporter.sendMail(mailOptions);
    console.log('Email sent: ' + info.response);
    return true;
  } catch (error) {
    console.error('Error sending OTP email:', error);
    throw error;
  }
}

// Send OTP via WhatsApp (placeholder function)
async function sendOtpWhatsApp(phone, otp) {
  try {
    console.log(`OTP ${otp} sent to WhatsApp: ${phone}`);
    // Implement actual WhatsApp API integration here
    return true;
  } catch (error) {
    console.error('Error sending OTP via WhatsApp:', error);
    throw error;
  }
}

module.exports = { generateOtp, sendOtpEmail, sendOtpWhatsApp };