# MailMuse · Email Agent Studio

A Python email drafting assistant with a responsive browser demo. It plans drafts by purpose and tone, supports CSV batch generation, and can optionally use a locally installed Ollama model for natural-language generation.

**Live demo:** [Open MailMuse Studio](https://shaikrubina1414.github.io/email-agent-studio/)

## Features

- Draft follow-ups, meeting requests, thank-you notes, announcements and general messages.
- Choose professional, friendly or concise wording.
- Generate multiple reviewable .eml files from a CSV.
- Optionally generate with a local Ollama model using the Python CLI.
- Edit, copy and download drafts in the browser.

## Run the Python project

Python 3.10 or newer is required. The default workflow uses only the standard library.

    python email_agent.py --topic "the project proposal" --recipient Alex --intent follow-up
    python email_agent.py --batch example.csv --output batch-drafts
    python -m unittest -v

Drafts are saved locally. Existing draft files are never overwritten by the CLI. Choose a different output directory when running again.

## Optional local AI

With Ollama and a compatible model already installed locally, pass its model name:

    python email_agent.py --topic "the project proposal" --intent follow-up --model YOUR_MODEL_NAME --output ai-drafts

The model is asked for a subject and body in JSON. Invalid output or a model timeout raises an error for review.

## Browser demo

GitHub Pages serves the HTML, CSS and JavaScript demo. The default draft generator works instantly without downloading a model. Enter a topic and key points, then choose a purpose, tone and length. Recipient, desired action and sign-off are optional.

Optional browser AI uses Qwen2.5 through Transformers.js. Enable it in Optional settings to download model files from Hugging Face on first use, approximately 1.8 GB for the larger model or 0.5 GB for the smaller model. Inference runs on the device. A desktop with sufficient memory and a reliable connection is recommended.

The AI runtime loads from jsDelivr and model weights from Hugging Face. The site itself is hosted on GitHub Pages. The browser demo requires a web server for its worker, so use the live site or serve this folder with `python -m http.server`.

## Project structure

    email_agent.py       Python drafting and batch workflow
    test_email_agent.py  Unit tests
    example.csv          Sample batch input
    index.html           Browser demo
    style.css            Responsive pastel styling
    studio.js            Browser draft generation and export
    ai-worker.js         Local browser model inference

## Scope

MailMuse creates drafts for human review. It does not send emails or connect to an email account. Review generated content before using it.

