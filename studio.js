"use strict";
const plans = {
  general: {
    subject:"Regarding", open:"I’m reaching out regarding", next:"I’d appreciate your thoughts when you have a chance.",
    detail:"Please let me know if any additional information would be helpful as we consider the next steps."
  },
  "follow-up": {
    subject:"Following up on", open:"I wanted to follow up on", next:"Please let me know if there are any updates or outstanding questions.",
    detail:"If there is anything else needed from my side, I’m happy to provide it so we can agree on how to proceed."
  },
  meeting: {
    subject:"Meeting request:", open:"I’d like to arrange a meeting to discuss", next:"Please share a convenient time to meet.",
    detail:"It would be useful to review the key points together and agree on any actions before we close the discussion."
  },
  "thank-you": {
    subject:"Thank you for", open:"I want to express my thanks for", next:"I appreciate the time and effort you have given.",
    detail:"Your support has been valuable, and I’m grateful for the opportunity to acknowledge your contribution."
  },
  announcement: {
    subject:"Update:", open:"I’m writing to share an update about", next:"Please let me know if you have any questions.",
    detail:"I’m happy to clarify any of the details and discuss what this means for the next steps."
  }
};
function sentence(value) {
  const s = value.trim();
  return s && !/[.!?]$/.test(s) ? s+"." : s;
}
function structuredDraft(b) {
  const p = plans[b.intent] || plans.general;
  const greeting = b.tone === "friendly" ? (b.recipient ? "Hi "+b.recipient+"," : "Hi there,") :
    (b.recipient ? "Dear "+b.recipient+"," : "Hello,");
  let opener = p.open;
  if (b.tone === "formal") opener = opener.replace("I’m","I am").replace("I’d","I would");
  const paragraphs = [sentence(opener+" "+b.topic)];
  const points = b.context.split(/\n+/).map(s=>s.trim().replace(/^[-•*]\s*/,"")).filter(Boolean);
  if (points.length) paragraphs.push(points.map(sentence).join(" "));
  if (b.action) {
    const action = b.action.replace(/^(please|could you please)\s+/i,"").replace(/[.!?]+$/,"");
    paragraphs.push("Please "+action.charAt(0).toLowerCase()+action.slice(1)+".");
  } else if (b.length !== "short") paragraphs.push(p.next);
  if (b.length === "detailed") paragraphs.push(p.detail);
  if (b.length === "short" && !b.action && !points.length) paragraphs.push(p.next);
  const closing = b.tone === "formal" ? "Sincerely," : b.tone === "friendly" ? "Thanks," : "Best regards,";
  return {subject:p.subject+" "+b.topic, body:greeting+"\n\n"+paragraphs.join("\n\n")+"\n\n"+closing+"\n"+(b.sender || "[Your name]")};
}
const el = id => document.getElementById(id);
let worker, workerMode, busy = false;
function showDraft(d, source) {
  el("subject").value=d.subject; el("body").value=d.body;
  el("draft").hidden=false; el("status").textContent="Draft ready · "+source+". Edit it before use.";
}
function finish() { busy=false; el("generate").disabled=false; }
function resetWorker() { if (worker) worker.terminate(); worker=null; }
el("use-ai").addEventListener("change", () => { el("model-label").hidden=!el("use-ai").checked; });
function startWorker() {
  if (worker) return;
  worker = new Worker("ai-worker.js", {type:"module"});
  worker.onmessage = ({data}) => {
    if (data.type === "status") el("status").textContent=data.text;
    if (data.type === "draft") { showDraft(data,"Local AI"); finish(); }
    if (data.type === "error") {
      el("status").textContent="AI could not finish. Uncheck local AI for an instant draft.";
      resetWorker(); finish();
    }
  };
  worker.onerror = () => {
    el("status").textContent="AI could not load. Uncheck local AI for an instant draft.";
    resetWorker(); finish();
  };
}
el("composer").addEventListener("submit", event => {
  event.preventDefault();
  if (busy) return;
  const b = Object.fromEntries(["recipient","topic","context","action","intent","tone","length","sender"].map(k=>[k,el(k).value.trim()]));
  if (!b.topic) { el("status").textContent="Enter an email topic first."; return; }
  if (!el("use-ai").checked) { showDraft(structuredDraft(b),"Instant draft"); return; }
  b.mode=el("model").value;
  if (worker && workerMode !== b.mode) resetWorker();
  workerMode=b.mode;
  busy=true; el("generate").disabled=true; el("status").textContent="Preparing local AI…";
  try { startWorker(); worker.postMessage(b); }
  catch { el("status").textContent="AI is unavailable. Uncheck local AI for an instant draft."; resetWorker(); finish(); }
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
