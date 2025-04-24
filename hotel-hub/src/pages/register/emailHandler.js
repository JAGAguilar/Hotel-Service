import { sendPasswordResetEmail, sendEmailVerification } from 'firebase/auth';
import emailjs from 'emailjs-com';

emailjs.init('8F_pR2bEMHic4E4eU'); // e.g., 'g0X3KfR-abcdef'


export const sendVerificationEmail = (user) => {

    sendEmailVerification(user).then(() => {
        console.log("Verification email sent to: ", user.email);
        alert("Check you email for a verification link");
    }).catch((error) => {
        console.error("Eror sendinf verification email:", error);
    })

}

export const sendEmail = async (templateParams) => {
    try {
      const result = await emailjs.send(
        'service_9m6itfb',
        'template_lk22i2p',
        templateParams
        
      );
      console.log('✅ Email sent:', result.text);
      return { success: true };
    } catch (error) {
      console.error('❌ EmailJS error:', error);
      return { success: false, error: error.text || error.message };
    }
  };

  export const handleEmail = async (name, email) => {
    const result = await sendEmail({
      name: name,
      email: email,
      
    });
  
    if (result.success) {
      alert('Email sent!');
    } else {
      alert('Failed to send email: ' + result.error);
    }
  };

