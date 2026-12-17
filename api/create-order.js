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

  try {
    const body = typeof req.body === "string" ? JSON.parse(req.body) : req.body || {};
    const {
      orderId,
      order_id,
      amount,
      order_amount,
      customerName,
      customer_name,
      customerEmail,
      customer_email,
      customerPhone,
      customer_phone,
      returnUrl,
      return_url,
    } = body;

    const clientId = process.env.CASHFREE_CLIENT_ID;
    const clientSecret = process.env.CASHFREE_CLIENT_SECRET;

    if (!clientId || !clientSecret) {
      return res.status(500).json({ error: "Cashfree keys missing on server" });
    }

    const finalOrderId = orderId || order_id || `order_${Date.now()}`;
    const finalAmount = Number(amount ?? order_amount);

    if (!finalAmount || finalAmount <= 0) {
      return res.status(400).json({ error: "Valid order amount is required" });
    }

    const payload = {
      order_id: finalOrderId,
      order_amount: finalAmount,
      order_currency: "INR",
      customer_details: {
        customer_id: String(customerPhone || customer_phone || `cust_${Date.now()}`).replace(/[^a-zA-Z0-9_-]/g, "_"),
        customer_name: customerName || customer_name || "Customer",
        customer_email: customerEmail || customer_email || "customer@shivaash.in",
        customer_phone: String(customerPhone || customer_phone || "9999999999"),
      },
      order_meta: {
        return_url:
          returnUrl ||
          return_url ||
          "https://shivaash-cashfree-backend-8tpb.vercel.app/?order_id={order_id}",
      },
    };

    const cfRes = await fetch("https://api.cashfree.com/pg/orders", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "x-api-version": "2023-08-01",
        "x-client-id": clientId,
        "x-client-secret": clientSecret,
      },
      body: JSON.stringify(payload),
    });

    const data = await cfRes.json();

    if (!cfRes.ok) {
      return res.status(cfRes.status).json({
        error: data?.message || "Cashfree order creation failed",
        details: data,
      });
    }

    return res.status(200).json(data);
  } catch (err) {
    return res.status(500).json({ error: err.message || "Internal server error" });
  }
}
