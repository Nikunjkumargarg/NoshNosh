from flask import Flask, request
import pandas as pd
import phonenumbers
import requests
import json
from email_sender2 import gmail_send_email

app = Flask(__name__)

# df = pd.read_excel("./preorder.xlsx")
lambda_endpoint = "https://fls8oe8xp7.execute-api.ap-south-1.amazonaws.com/dev/nosh-orders"

order_queue_response = requests.get('https://fls8oe8xp7.execute-api.ap-south-1.amazonaws.com/dev/order-queue')
order_queue_map = json.loads(order_queue_response.text)


@app.route('/', methods=['POST'])
def wix_webhook():
    data = request.json['data']
    shipping_contact_details = data["shippingInfo"]["logistics"]["shippingDestination"]["contactDetails"]
    shipping_first_name = shipping_contact_details.get("firstName", "").title()
    shipping_last_name = shipping_contact_details.get("lastName", "").title()
    
    name = shipping_first_name + " " + shipping_last_name
    # data["contact"]["name"].get("first", "").title() + " " + data["contact"]["name"].get("last", "").title()
    phone_number = data["contact"]["phone"]
    email = data["contact"]["email"]
    orderNumber = data["orderNumber"]
    
    #Phone-Number parsing
    try:
        parsed_number = phonenumbers.parse(phone_number, "IN")
        national_number = phonenumbers.format_number(parsed_number, phonenumbers.PhoneNumberFormat.E164)[-10:]
        print(national_number)
    except phonenumbers.NumberParseException:
        national_number = -1
    
    
    #PreOrder Price calculation
    # if email in df.iloc[:, 0].values or (national_number != -1 and national_number in df.iloc[:, 1].astype(str).values):
    #     price = "39000"
    #     display_price = "39,000"
    # else:
    #     price = "49000"
    #     display_price = "49,000"
    
        
    #Delivery City Generation
    # delivery_address = data["contact"]["address"]
    # other_addresses = data["contact"]["addresses"]
    # if other_addresses:
    #     for item in other_addresses:
    #         if item['tag'] == "SHIPPING":
    #             delivery_address = item["address"]
    
    # print(delivery_address)
    # city = delivery_address['city']    
    
    order_queue = order_queue_map['Outside Queue']
    order_queue_map['Outside Queue'] =  str(int(order_queue_map['Outside Queue']) + 1)
    
    # if city.lower().strip() in ['bangalore', 'bengaluru', 'blr']:
    #     order_queue = order_queue_map['Bangalore Queue']
    #     order_queue_map['Bangalore Queue'] =  str(int(order_queue_map['Bangalore Queue']) + 1)
    # else:
    #     order_queue = order_queue_map['Outside Queue']
    #     order_queue_map['Outside Queue'] = str(int(order_queue_map['Outside Queue']) + 1)
    
    
    #Mail Content Generation
    response = generate_html_table(data['lineItems'])
    mail_html = (generate_mail_html(name if name else "Customer", 
                                    national_number if national_number != -1 else phone_number , 
                                    response['table'], response['amount'], "64,999.00", order_queue, orderNumber))
    
    print(mail_html)
    gmail_send_email(mail_html, email)
        # mail_html, './credentials.json')
    
    
    # Updating Order Queue
    updated_order_queue_json = {
                                "PhoneNumber": "Metadata",
                                "OrderID": "Nosh",
                                "NextSerial": order_queue_map
                            }
    try:
        response = requests.patch(lambda_endpoint, json=updated_order_queue_json)
        response.raise_for_status() 
        print("Order Queue updated successfully")
    except requests.RequestException as e:
        print("Error updating database:", e)
        

    #Posting Order data to DB
    order_data_map = {
        "PhoneNumber": national_number,
        "OrderID": data["orderNumber"],
        "QueueNumber": order_queue,
        "NoshPrice": "64,999.00"
    } 
    for key, value in data.items():
        order_data_map[key] = value
            
    try:
        response = requests.post(lambda_endpoint, json=order_data_map)
        response.raise_for_status() 
        print("Order data uploaded successfully")
    except requests.RequestException as e:
        print("Error uploading data to database:", e)
    
    return 'OK', 200
    
    
def generate_html_table(lineItems):
    amount=0
    html_table = '<table border="1" style="border-collapse: collapse">'
    html_table += '''<tr>
                        <th style=" background-color: #f24a07">Product</th>
                        <th style="background-color:#f24a07">Quantity</th>
                        <th style="background-color: #f24a07">Cost</th>
                    </tr>'''

    for data in lineItems:
        item = data['itemName']
        price = data['totalPrice']['value']
        quantity = data['quantity']
        amount+=int(float(price))
        html_table += f'''<tr>
                            <td style="text-align: left; padding: 15px">{item}</td>
                            <td style="text-align: center; padding: 15px">{quantity}</td>
                            <td style="text-align: center; padding: 15px">₹{price}</td>
                        </tr>'''
    
    html_table += "</table>"
    
    return ({'table':html_table,'amount':amount})
     

def generate_mail_html(name, phone_number, table, amount, price, order_queue, orderNumber):
    early_access_line = ""
    if amount >= 9999:
        early_access_line = f"<p>Early Access Price for Nosh Device: ₹{price}</p>"
    
    print("amount",amount)
    balance_note = ""
    if amount <= 15000:
        balance_note = """
        <p>We will connect with you two weeks prior to delivery for order finalization and settlement of the balance payment.</p>
        """
    print("balance note", balance_note)
    return(f"""<!DOCTYPE html>
    <html lang="en">
    <head>
        <meta charset="UTF-8">
        <meta name="viewport" content="width=device-width, initial-scale=1.0">
        <style>
            table {{
                width: 80%;
                margin: 0 auto;
                border-collapse: collapse;
            }}
            th, td {{
                padding: 10px;
                text-align: center;
                border: 1px solid black;
            }}
        </style>
    </head>
    
    <body display: flex; justify-content: center; align-items: center;>
        <p>Hi {name},</p>
        <p>We are delighted to inform you that Nosh, your personal cooking robot, has been confirmed! You will soon have delicious dishes across cuisines at your fingertips.</p>
        <p> <strong>Please find your order details below:</strong </p>
        
        <p> Nosh Order Number: {orderNumber}</p>
        <p> Phone: {phone_number}</p>       
               
        {table}
        <p> Total Amount Paid: ₹{amount}</p>
        {balance_note}
        <h3>Delivery & Support:</h3>
        <p><b>Expected Delivery:</b> Your Nosh will be delivered within next 30 days</p>
        <p><b>Delivery Related Queries:</b> Call us at +91 6366 377 918 (10 AM to 9PM)</p>
        <p><b>Post Delivery Support:</b> Call/WhatsApp us at +91 89517 00937 (8AM to 11PM weekdays, 8AM to 4PM weekends)</p>

        <p>Meanwhile, to explore recipes and gear up for your adventure into the culinary world of Nosh, please download the Nosh app:</p>
        <ul>
            <li>Android: <a href="https://play.google.com/store/apps/details?id=com.euphotic.noshApp&hl=en">https://play.google.com/store/apps/details?id=com.euphotic.noshApp&hl=en</a></li>
            <li>iOS: <a href="https://apps.apple.com/in/app/nosh-companion/id1615978089">https://apps.apple.com/in/app/nosh-companion/id1615978089</a></li>
        </ul>
        <p><b>Best Regards,<br>Team Nosh</b></p>
        <p>For exciting updates right from our Nosh kitchen, please stay connected with us:</p>
        <ul>
            <li>YouTube: <a href="https://www.youtube.com/@letsnosh">https://www.youtube.com/@letsnosh</a></li>
            <li>Instagram: <a href="https://www.instagram.com/letsnosh.io/">https://www.instagram.com/letsnosh.io/</a></li>
            <li>LinkedIn: <a href="https://www.linkedin.com/company/nosh-robotics">https://www.linkedin.com/company/nosh-robotics</a></li>
            <li>Twitter: <a href="https://x.com/letsnoshhq">https://x.com/letsnoshhq</a></li>
        </ul>                        
    </body>
    </html>""")


if __name__ == '__main__':
    app.run(debug=True, host='0.0.0.0', port=5000)
