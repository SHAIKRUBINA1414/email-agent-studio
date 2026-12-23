"use strict";
const plans = {
  general:["Regarding","I’m reaching out regarding","I’d appreciate your perspective on this and would be happy to discuss the next steps."],
  "follow-up":["Following up on","I wanted to follow up on","Please let me know if there are any updates or if you need anything further from me."],
  meeting:["Meeting request:","I’d like to arrange a meeting to discuss","Please share your availability so we can find a convenient time."],
  "thank-you":["Thank you for","I want to thank you for your support with","Your time and help are greatly appreciated."],
  announcement:["Update:","I’m writing to share an update about","Please feel free to reach out with any questions."]
};
function templateDraft(b) {
  const [prefix, opener, next] = plans[b.intent];
  const greeting = b.tone === "friendly" ? (b.recipient ? "Hi "+b.recipient+"," : "Hi there,") : (b.recipient ? "Hello "+b.recipient+"," : "Hello,");
  const start = opener+" "+b.topic+".";
  const paragraphs = [start];
  if (b.context) paragraphs.push(b.context);
  if (b.action) paragraphs.push("Could you please "+b.action.replace(/[.!?]+$/,"")+"?");
  else if (b.length !== "short") paragraphs.push(next);
  if (b.length === "detailed" && !b.context)
    paragraphs.push("I’d like to make sure we have the right information and agree on a practical way forward.");
  if (b.length === "short" && !b.action) paragraphs.push(next);
  const closing = b.tone === "formal" ? "Sincerely," : b.tone === "professional" ? "Best regards," : "Thanks,";
  return {subject:prefix+" "+b.topic,body:greeting+"\n\n"+paragraphs.join("\n\n")+"\n\n"+closing+"\n"+(b.sender || "[Your name]")};
}
const el = id => document.getElementById(id);
let worker, workerMode, busy = false;
function showDraft(d, source) {
  el("subject").value=d.subject; el("body").value=d.body;
  el("draft").hidden=false; el("status").textContent="Draft ready · "+source+". Review and edit before use.";
}
function finish() { busy=false; el("generate").disabled=false; }
function startWorker() {
  if (worker) return;
  worker = new Worker("ai-worker.js", {type:"module"});
  worker.onmessage = ({data}) => {
    if (data.type === "status") el("status").textContent=data.text;
    if (data.type === "draft") { showDraft(data,"Local AI"); finish(); }
    if (data.type === "error") {
      el("status").textContent="AI could not finish: "+data.text+" Select instant template or try again.";
      worker.terminate(); worker=null; finish();
    }
  };
  worker.onerror = () => {
    el("status").textContent="AI could not load on this device. Select instant template or try again.";
    worker.terminate(); worker=null; finish();
  };
}
el("composer").addEventListener("submit", event => {
  event.preventDefault();
  if (busy) return;
  const b = Object.fromEntries(["recipient","topic","context","action","intent","tone","length","sender","mode"].map(k=>[k,el(k).value.trim()]));
  if (!b.topic) { el("status").textContent="Enter a topic first."; return; }
  if (b.mode === "template") { showDraft(templateDraft(b),"Template"); return; }
  if (worker && workerMode !== b.mode) { worker.terminate(); worker=null; }
  workerMode=b.mode;
  busy=true; el("generate").disabled=true; el("status").textContent="Preparing local AI…";
  try { startWorker(); worker.postMessage(b); }
  catch { el("status").textContent="AI is unavailable. Select instant template."; finish(); }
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
