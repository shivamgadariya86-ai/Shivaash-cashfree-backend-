export default async function handler(req, res) {
  res.setHeader("Access-Control-Allow-Origin", "*");
  res.setHeader("Access-Control-Allow-Methods", "POST, OPTIONS");
  res.setHeader("Access-Control-Allow-Headers", "Content-Type");

  if (req.method === "OPTIONS") {
    return res.status(200).end();
  }

  if (req.method !== "POST") {
    return res.status(405).json({ error: "Method not allowed. Use POST." });
  }

  const CASHFREE_APP_ID = process.env.CASHFREE_APP_ID;
  const CASHFREE_SECRET_KEY = process.env.CASHFREE_SECRET_KEY;

  if (!CASHFREE_APP_ID || !CASHFREE_SECRET_KEY) {
    return res.status(500).json({ error: "Cashfree keys missing in server environment." });
  }

  try {
    const {
      orderId,
      amount,
      customerId,
      customerName,
      customerEmail,
      customerPhone,
      returnUrl,
    } = req.body || {};

    if (!orderId || !amount || !customerPhone) {
      return res.status(400).json({
        error: "orderId, amount, and customerPhone are required.",
      });
    }

    const cleanPhone = String(customerPhone).replace(/\D/g, "").slice(-10);

    const response = await fetch("https://api.cashfree.com/pg/orders", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "x-api-version": "2023-08-01",
        "x-client-id": CASHFREE_APP_ID,
        "x-client-secret": CASHFREE_SECRET_KEY,
      },
      body: JSON.stringify({
        order_id: String(orderId),
        order_amount: Number(amount),
        order_currency: "INR",
        customer_details: {
          customer_id: String(customerId || "cust_guest"),
          customer_name: String(customerName || "Customer"),
          customer_email: String(customerEmail || "care@shivaash.in"),
          customer_phone: cleanPhone,
        },
        order_meta: {
          return_url:
            returnUrl ||
            `https://shivaash-merge-ecom-web.web.app/?order_id=${encodeURIComponent(orderId)}`,
        },
      }),
    });

    const data = await response.json();

    if (!response.ok) {
      return res.status(response.status).json(data);
    }

    return res.status(200).json({
      payment_session_id: data.payment_session_id,
      order_id: data.order_id,
    });
  } catch (error) {
    return res.status(500).json({ error: error.message });
  }
}
