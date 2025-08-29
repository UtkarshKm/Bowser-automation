import "dotenv/config";
import {Agent, run, tool} from "@openai/agents";
import {z} from "zod";
import puppeteer from "puppeteer";

// Declare browser and page variables in global scope
let browser;
let page;

const open_browser = tool({
	name: "open_browser",
	description: "Opens the browser",
	parameters: z.object({}),
	async execute() {
		browser = await puppeteer.launch({
			headless: false,
			args: [
				"--disable-extensions",
				"--disable-file-system",
				"--no-sandbox",
				"--disable-setuid-sandbox",
				"--disable-dev-shm-usage",
			],
		});
		page = await browser.newPage();
		return "Browser has been opened";
	},
});

const open_url_in_browser = tool({
	name: "open_url",
	description: "opens the given url in a page in puppeteer",
	parameters: z.object({
		url: z.string(),
	}),
	async execute({url}) {
		// Navigate first
		await page.goto(url, {waitUntil: "domcontentloaded", timeout: 30000});

		// Set viewport after navigation
		await page.setViewport({width: 1080, height: 1024});

		// Wait for page to stabilize
		await page.waitForTimeout(2000);

		// Additional wait for any dynamic content
		try {
			await page.waitForFunction(
				() => {
					return document.readyState === "complete";
				},
				{timeout: 10000}
			);
		} catch (e) {
			console.log("Page ready state timeout, but continuing...");
		}

		return "Page has been successfully opened and fully loaded";
	},
});

const extract_form_elements = tool({
	name: "extract_form_elements",
	description: "Extracts form elements from the page",
	parameters: z.object({}),
	async execute() {
		return await page.evaluate(() => {
			const inputs = Array.from(document.querySelectorAll("input")).map(
				(input) => ({
					id: input.id,
					name: input.name,
					type: input.type,
					placeholder: input.placeholder,
					label: input.labels?.[0]?.innerText || null,
				})
			);

			const buttons = Array.from(document.querySelectorAll("button")).map(
				(button) => ({
					text: button.innerText,
					type: button.type,
				})
			);
			console.log({inputs, buttons});

			return {inputs, buttons};
		});
	},
});

const websiteAutomationAgent = new Agent({
	model: "gpt-4.1-mini",
	name: "WebSite Automation Agent",
	instructions: `
  You are browser automation agent who can open browser using provided tools . You will be given a task to perform  to fill a form.
  
  eg User want to visit https:example.com

  first open the browser using open_browser tool
  then open the url using open_url_in_browser tool
  uses extract_form_elements tool to extract form elements and return relevant data that need to be filled and the button that needs to be clicked. for now just send the data and button details
  `,
	tools: [open_url_in_browser, open_browser, extract_form_elements],
});

function main() {
	run(
		websiteAutomationAgent,
		"Visit https://ui.chaicode.com/auth/signup and open the page"
	)
		.then((result) => {
			console.log(result.finalOutput);
		})
		.catch(console.error);
}

main();
