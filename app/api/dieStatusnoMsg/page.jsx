// pages/api/send-email.js
import sgMail from '@sendgrid/mail';
import { collection, addDoc } from "firebase/firestore";
import { db } from '../../../firebase' // Adjust the import according to your project structure

sgMail.setApiKey(process.env.SENDGRID_API_KEY); // Access the environment variable

const sendEmail = async () => {
  const msg = {
    to: 'recipient@example.com', // Change to your recipient
    from: 'sender@example.com', // Change to your verified sender
    subject: 'Die Status Alert',
    text: 'The die status is "no". Please check the system.',
    html: '<strong>The die status is "no". Please check the system.</strong>',
  };

  try {
    await sgMail.send(msg);
    console.log('Email sent');
  } catch (error) {
    console.error('Error sending email: ', error);
  }
};

export default async function handler(req, res) {
    if (req.method === 'POST') {
      const { name, dieNum, gdnum, dieStatus } = req.body;
  
      try {
        // Add a new document to the collection
        await addDoc(collection(db, 'yourCollectionName'), {
          name,
          dieNum,
          gdnum,
          dieStatus,
          timestamp: new Date(),
        });
        console.log('Document added');
  
        // Check if dieStatus is "no" and send an email
        if (dieStatus.toLowerCase() === 'no') {
          await sendEmail();
        }
  
        res.status(200).json({ message: 'Document added and email sent if necessary' });
      } catch (error) {
        console.error('Error adding document: ', error.message);
        res.status(500).json({ error: 'Error adding document: ' + error.message });
      }
    } else {
      res.setHeader('Allow', ['POST']);
      res.status(405).end(`Method ${req.method} not allowed`);
    }
  }