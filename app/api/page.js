const sgMail = require('@sendgrid/mail')

sgMail.setApiKey(process.env.SENDGRID_API_KEY)

export default (req, res) => {
  // res.status(200).json({ mail: 'value' })
  const msg = {
    to: 'sujay.pmna@gmail.com',
    from: 'benecopackaging3640@gmail.com',
    subject: 'Hey There 😀',
    text: "message"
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