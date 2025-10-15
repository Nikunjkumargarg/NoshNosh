import smtplib
from email.mime.multipart import MIMEMultipart
from email.mime.text import MIMEText

def gmail_send_email(body, recipient_email):
    smtp_server = 'smtp.gmail.com'
    smtp_port = 587
    smtp_username = "payments@euphotic.io"
    smtp_password = "ytkq qurd ejfr gwkr"

    # Create a connection to the SMTP server
    server = smtplib.SMTP(smtp_server, smtp_port)
    server.starttls()  # Start TLS encryption

    # Login to the SMTP server
    server.login(smtp_username, smtp_password)

    # Create a MIME message
    message = MIMEMultipart()
    sender_email = 'payments@euphotic.io'
    message['From'] = "Nosh Robotics"
    message['To'] = recipient_email
    message['Subject'] = 'Congratulations! Your Nosh is Confirmed'
    # message['Bcc'] = "sanjogagarwal5@gmail.com"
    
    # Attach the body of the email
    message.attach(MIMEText(body, 'HTML'))
    print(recipient_email)
    # server.sendmail(sender_email, ["sudeep@euphotic.io", "sanjogagarwal5@gmail.com", "bhuvan@euphotic.io"], message.as_string())
    server.sendmail(sender_email, [recipient_email, "sudeep@euphotic.io", "sanjog@euphotic.io", "amitgupta@euphotic.io", "rishabh@euphotic.io"], message.as_string())

    # Close the connection to the SMTP server
    server.quit()