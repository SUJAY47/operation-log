const sgMail = require('@sendgrid/mail')

sgMail.setApiKey(process.env.SENDGRID_API_KEY)

export default (req, res) => {
  const dieNum = req.body;
  
  const msg = {
    to: 'jithinthomasv99@gmail.com',
    from: 'benecopackaging3640@gmail.com',
    subject: 'Die status updated',
    text: `The die number is: ${dieNum}`,
    html: `<strong>The die number is: ${dieNum}</strong>`,
  }
  //ES6
  sgMail.send(msg).then(
    () => {},
    (error) => {
      console.error(error)

      if (error.response) {
        console.error(error.response.body)
      }
    }
  )
}