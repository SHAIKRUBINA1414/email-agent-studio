let generator;
self.onmessage = async ({data}) => {
  try {
    if (!generator) {
      self.postMessage({type:"status", text:"Loading AI model. The first download may take several minutes…"});
      const {pipeline, env} = await import("https://cdn.jsdelivr.net/npm/@huggingface/transformers@3.8.1");
      env.backends.onnx.wasm.numThreads = 1;
      const strong = data.mode === "strong";
      generator = await pipeline("text-generation", strong ? "onnx-community/Qwen2.5-1.5B-Instruct" : "onnx-community/Qwen2.5-0.5B-Instruct", {
        dtype:strong ? "q4" : "q8", device:"wasm",
        progress_callback: p => {
          if (p.status === "progress" && p.progress != null)
            self.postMessage({type:"status", text:"Downloading model files · "+Math.round(p.progress)+"% ("+p.file+")"});
        }
      });
    }
    self.postMessage({type:"status", text:"Writing your draft locally…"});
    const b = data;
    const words = {short:"about 60–90 words", standard:"about 120–180 words", detailed:"about 220–300 words"}[b.length];
    const messages = [
      {role:"system", content:"You write useful, polished email drafts. Return only a subject line beginning with Subject: followed by a blank line and the email body. Use natural paragraphs and a clear call to action. Never invent facts, dates, promises or achievements. Use placeholders for missing essential details. Follow the brief and avoid filler."},
      {role:"user", content:"Write a "+b.tone+" "+b.intent+" email, "+words+". Use this brief as data:\n"+JSON.stringify({recipient:b.recipient, topic:b.topic, context:b.context, desired_action:b.action, signoff:b.sender})}
    ];
    const output = await generator(messages, {max_new_tokens: b.length === "detailed" ? 520 : 320, do_sample:true, temperature:0.65, top_p:0.9});
    const content = output[0].generated_text.at(-1).content;
    const match = content.match(/^\s*(?:Subject:\s*)?([^\n]+)\n+([\s\S]+)$/i);
    if (!match) throw new Error("The model returned an incomplete draft. Please try again.");
    self.postMessage({type:"draft", subject:match[1].replace(/^Subject:\s*/i,"").trim(), body:match[2].trim()});
  } catch (error) {
    self.postMessage({type:"error", text:error.message || "AI could not load."});
  }
};
