"use client";

import { FormEvent, useState } from "react";

const enquiryTypes = ["Product Question", "Subscription", "Wholesale", "Restaurant / Chef", "Nutritionist Partnership", "Grow Your Own", "Grow Rack", "Other"];

export function ContactForm() {
  const [state, setState] = useState<"idle" | "sending" | "success" | "error">("idle");
  const [message, setMessage] = useState("");
  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault(); setState("sending"); setMessage("");
    const form = new FormData(event.currentTarget);
    const payload = Object.fromEntries(form.entries());
    try {
      const response = await fetch("/api/enquiries", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify(payload) });
      const result = await response.json();
      if (!response.ok) throw new Error(result.error || "We could not send your enquiry.");
      setState("success"); setMessage("Thank you — your enquiry has been saved. SproutEssence will get back to you shortly."); event.currentTarget.reset();
    } catch (error) { setState("error"); setMessage(error instanceof Error ? error.message : "Something went wrong. Please try WhatsApp instead."); }
  }
  return <form className="premium-form" onSubmit={submit}><div className="field-grid"><label>Full name<input name="name" autoComplete="name" required /></label><label>Mobile<input name="mobile" autoComplete="tel" inputMode="numeric" pattern="[6-9][0-9]{9}" required /></label></div><label>Email<input name="email" type="email" autoComplete="email" required /></label><label>Enquiry type<select name="type" required defaultValue=""><option value="" disabled>Select one</option>{enquiryTypes.map((type) => <option key={type}>{type}</option>)}</select></label><label>How can we help?<textarea name="message" rows={5} required /></label><button className="button" disabled={state === "sending"}>{state === "sending" ? "Sending…" : "Send enquiry"}</button>{message && <p className={`form-message ${state}`} role="status">{message}</p>}</form>;
}
