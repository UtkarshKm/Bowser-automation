## 🚧 Work in progress 🚧
# ONLY RUN FormAgent.js


# Bowser-automation

This repository contains simple Puppeteer-based scripts to automate form interactions. The key file `formAgent.js` extracts form inputs from a page and fills them using provided user data. The code is a starting point for converting into an LLM-driven agent.

## `formAgent.js`

- Purpose: Extract inputs and buttons from a signup/login page and auto-fill fields with a 1s delay between fields.
- Key functions:
  - `extractFormElements(page)`: Collects `input` and `button` elements and returns their attributes.
  - `fillForm(page, formElements, userData)`: Types into matched fields and submits the form.
  - `runAgent(url, userData)`: High-level flow launching Puppeteer, extracting the form, and filling it.

## Usage

1. Install dependencies:

```bash
npm install
```

2. Create a `.env` file (copy `.env.example`) and set any required values.

3. Run the script:

```bash
node formAgent.js
```

> Note: `formAgent.js` currently runs with Puppeteer in non-headless mode for debugging.

## Environment variables 

Paste the following into `.env` or see `.env.example`:

```
OPENAI_API_KEY=your_openai_api_key_here
```
(currently not needed as LLM is not integrated)

## Next steps to convert into an LLM-driven agent

- Integrate an LLM (OpenAI or local) to:
  - Map natural language field descriptions to form field names/ids.
  - Generate realistic form data based on prompts.
  - Decide which buttons to press or handle multi-step flows.
- Add a config layer to define site-specific field mappings and policies.
- Implement retries, error handling, and headless mode toggling via env.
- Ensure secrets are loaded securely from `.env` and never committed.

## Troubleshooting

- If fields are not filled, inspect the console output — `extractFormElements` logs the found fields.

- Timeouts can be adjusted by modifying `waitForSelector` timeouts in `fillForm`.

---

