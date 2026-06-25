export async function sendEmail({
  to,
  subject,
  html,
}: {
  to: string;
  subject: string;
  html: string;
}) {
  const apiKey = process.env.RESEND_API_KEY;

  if (!apiKey) {
    console.log(`
==================================================
[MOCK EMAIL SENT VIA RESEND]
To: ${to}
Subject: ${subject}
==================================================
`);
    return { data: { id: "mock_resend_id_" + Date.now() }, error: null };
  }

  try {
    const res = await fetch("https://api.resend.com/emails", {
      method: "POST",
      headers: {
        "Authorization": `Bearer ${apiKey}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        from: "Bingelyyy <noreply@resend.dev>", // Resend test sandbox sender
        to: [to],
        subject,
        html,
      }),
    });

    if (!res.ok) {
      const errorText = await res.text();
      console.error("Resend API error response:", errorText);
      return { data: null, error: errorText };
    }

    const data = await res.json();
    return { data, error: null };
  } catch (err: any) {
    console.error("Failed to send email via Resend:", err);
    return { data: null, error: err.message || err };
  }
}
