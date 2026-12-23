"use strict";
const intents = {
  "follow-up":["Following up on","I wanted to follow up on {topic}. Please let me know if there are any updates."],
  "meeting":["Meeting request:","I would like to schedule a meeting to discuss {topic}. Please share a time that works for you."],
  "thank-you":["Thank you for","Thank you for your time and support with {topic}. I appreciate your help."],
  "announcement":["Update:","I am writing to share an update about {topic}. Please let me know if you have any questions."],
  "general":["Regarding","I am reaching out regarding {topic}. Please let me know your thoughts when you have a moment."]
};
function generateDraft(recipient, topic, intent, tone) {
  recipient = recipient.trim().replace(/\s+/g," ");
  topic = topic.trim().replace(/\s+/g," ");
  if (!topic || !intents[intent]) throw new Error("Enter a topic and purpose.");
  const [prefix, template] = intents[intent];
  const greeting = tone === "friendly" ? (recipient ? "Hi "+recipient+"," : "Hi there,") : (recipient ? "Hello "+recipient+"," : "Hello,");
  let body = template.replace("{topic}", () => topic);
  if (tone === "concise") body = body.split(". ")[0].replace(/\.$/,"")+".";
  const closing = tone === "professional" ? "Best regards," : "Thanks,";
  return {subject:prefix+" "+topic, body:greeting+"\n\n"+body+"\n\n"+closing+"\n[Your name]"};
}
if (typeof document !== "undefined") {
  const el = id => document.getElementById(id);
  el("composer").addEventListener("submit", event => {
    event.preventDefault();
    try {
      const draft = generateDraft(el("recipient").value,el("topic").value,el("intent").value,el("tone").value);
      el("subject").value=draft.subject; el("body").value=draft.body;
      el("draft").hidden=false; el("status").textContent="Draft ready. Edit it before use.";
    } catch (error) { el("status").textContent=error.message; }
  });
  el("copy").addEventListener("click", async () => {
    try { await navigator.clipboard.writeText("Subject: "+el("subject").value+"\n\n"+el("body").value); el("status").textContent="Draft copied."; }
    catch { el("status").textContent="Copy unavailable. Select and copy the draft text."; }
  });
  el("download").addEventListener("click", () => {
    const subject=el("subject").value.replace(/[\r\n]/g," ");
    const blob=new Blob(["Subject: "+subject+"\r\nX-Unsent: 1\r\nContent-Type: text/plain; charset=UTF-8\r\n\r\n"+el("body").value],{type:"message/rfc822"});
    const url=URL.createObjectURL(blob), link=document.createElement("a");
    link.href=url; link.download="email-draft.eml"; link.click(); URL.revokeObjectURL(url);
  });
}
if (typeof module !== "undefined") module.exports={generateDraft};
