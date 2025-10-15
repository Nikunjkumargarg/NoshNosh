export async function sendMail(emailId, templateName, data) {
    try {
        console.log("Sending email to", emailId, "with template", templateName);
        
        const emailTemplate = getEmailTemplate(templateName, data);
        
        const response = await fetch(
            "https://fls8oe8xp7.execute-api.ap-south-1.amazonaws.com/dev/email-sender",
            {
                method: "POST",
                headers: {
                    "Content-Type": "application/json",
                },
                body: JSON.stringify({
                    to: emailId,
                    subject: emailTemplate.subject,
                    body: emailTemplate.body,
                    isHtml: true
                }),
            }
        );

        const result = await response.json();
        console.log("Email sent successfully:", result);
    } catch (error) {
        console.error("Error sending email:", error);
    }
}

const getEmailTemplate = (templateName, data) => {
    const templates = {
        "ticket-assigned": {
            subject: `Nosh Customer Ticket - ${data.ticketNumber}`,
            body: `
                <!DOCTYPE html>
                <html>
                <head>
                    <title>Nosh Ticket</title>
                </head>
                <body>
                    <p>Hello,</p>
                    <p>Ticket ${data.ticketNumber} has been assigned to you.</p>
                    <p>It was opened on: ${new Date(parseInt(data.openedOn) * 1000).toLocaleString('en-GB')} by ${data.openedBy}.</p>
                    <p>Please review the same.</p>
                    <p>Best regards,</p>
                    <p>Nosh Support</p>
                </body>
                </html>
            `,
        },
    };

    return templates[templateName] || { subject: "", body: "" };
};