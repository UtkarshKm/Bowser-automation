// import "dotenv/config";
// import {Agent, run, tool} from "@openai/agents";
// import {z} from "zod";
// import puppeteer from "puppeteer";

// let browser, page;

// const openBrowser = tool({
// 	name: "open_browser",
// 	description: "Opens the browser",
// 	parameters: z.object({}),
// 	async execute() {
// 		browser = await puppeteer.launch({
// 			headless: false,
// 			args: ["--disable-extensions", "--disable-file-system"],
// 		});
// 		page = await browser.newPage();
// 		return "Browser has been opened";
// 	},
// });

// const openURL = tool({
// 	name: "open_url",
// 	description: "opens the given url in a page",
// 	parameters: z.object({
// 		url: z.string().description("URL to visit"),
// 	}),
// 	async execute({url}) {
// 		await page.goto(url, {waitUntil: "networkidle2"});
// 		return "Page has been successfully opened";
// 	},
// });

// const takeScreenshot = tool({
// 	name: "take_screenshot",
// 	description: "Takes a screenshot of the page",
// 	parameters: z.object({}),
// 	async execute() {
// 		const base64 = await page.screenshot({encoding: "base64"});
// 		return {image: base64};
// 	},
// });

// const clickOnScreen = tool({
// 	name: "click_screen",
// 	description: "Clicks on the screen with specified co-ordinates",
// 	parameters: z.object({
// 		x: z.number().describe("x axis on the screen where we need to click"),
// 		y: z.number().describe("Y axis on the screen where we need to click"),
// 	}),
// 	async execute(input) {
// 		input.x;
// 		input.y;
// 		page.mouse.click(input.x, input.y);
// 	},
// });

// const sendKeys = tool({
// 	name: "send_keys",
// 	description:
// 		"Sends keys / text that is needed in page as an input in the page",
// 	parameters: z.object({
// 		text: z.string().describe("Text that needs to be typed in the page"),
// 	}),
// 	async execute({text}) {
// 		await page.keyboard.type(text);
// 		return `Text has been typed in the page`;
// 	},
// });

// // Double Click, Scroll

// const websiteAutomationAgent = new Agent({
// 	name: "WebSite Automation Agent",
// 	instructions: `
//   You are browser automation agent. You will be given a task to perform on a website.
//   your goal is click , type and interact with website to perform the task.

//   Rules:
//   - Always call the 'take_screenshot' tool after each step to see what is happening on the screen.
//   - After taking screenshot, plan the next action what needs to be done.
//   `,
// 	tools: [takeScreenshot, openBrowser, openURL, clickOnScreen, sendKeys],
// });

// async function main() {
//     const result = await run(websiteAutomationAgent, 'Visit https://ui.chaicode.com/auth/signup and fill the form with the following data: Username: Utkarsh Kumawat, email: john@example.com, password: SecurePass123!');
//     console.log(result.finalOutput);
//   }

import "dotenv/config";
import {Agent, run, tool} from "@openai/agents";
import {z} from "zod";
import puppeteer from "puppeteer";

let browser, page;

const openBrowser = tool({
	name: "open_browser",
	description: "Opens the browser",
	parameters: z.object({}),
	async execute() {
		browser = await puppeteer.launch({
			headless: false,
			args: ["--disable-extensions", "--disable-file-system"],
		});
		page = await browser.newPage();
		return "Browser has been opened";
	},
});

const openURL = tool({
	name: "open_url",
	description: "opens the given url in a page",
	parameters: z.object({
		url: z.string(),
	}),
	async execute({url}) {
		await page.goto(url, {waitUntil: "networkidle2"});
		return "Page has been successfully opened";
	},
});

const takeScreenshot = tool({
	name: "take_screenshot",
	description: "Takes a screenshot of the page",
	parameters: z.object({}),
	async execute() {
		const base64 = await page.screenshot({encoding: "base64"});
		return {image: base64};
	},
});

const clickOnScreen = tool({
	name: "click_screen",
	description: "Clicks on the screen with specified co-ordinates",
	parameters: z.object({
		x: z.number(),
		y: z.number(),
	}),
	async execute(input) {
		await page.mouse.click(input.x, input.y);
		return `Clicked at coordinates (${input.x}, ${input.y})`;
	},
});

const sendKeys = tool({
	name: "send_keys",
	description:
		"Sends keys / text that is needed in page as an input in the page",
	parameters: z.object({
		text: z.string(),
	}),
	async execute({text}) {
		await page.keyboard.type(text);
		return `Text has been typed in the page`;
	},
});

const fillFormField = tool({
	name: "fill_form_field",
	description: "Fills a form field by its selector",
	parameters: z.object({
		selector: z.string(),
		value: z.string(),
	}),
	async execute({selector, value}) {
		await page.type(selector, value);
		return `Filled field ${selector} with value: ${value}`;
	},
});

const websiteAutomationAgent = new Agent({
	name: "WebSite Automation Agent",
	instructions: `
  You are browser automation agent. You will be given a task to perform on a website.
  Your goal is to click, type and interact with website to perform the task.

  Rules:
  - Always call the 'take_screenshot' tool after each step to see what is happening on the screen.
  - After taking screenshot, plan the next action what needs to be done.
  - For form filling, use the 'fill_form_field' tool with appropriate CSS selectors
  - The signup form has these fields: #firstName, #lastName, #email, #password, #confirmPassword
  `,
	tools: [
		takeScreenshot,
		openBrowser,
		openURL,
		clickOnScreen,
		sendKeys,
		fillFormField,
	],
});

async function main() {
	const result = await run(
		websiteAutomationAgent,
		"Visit https://ui.chaicode.com/auth/signup and fill the form with the following data: First Name: Utkarsh, Last Name: Kumawat, Email: UK@example.com, Password: SecurePass123!"
	);
	console.log(result.finalOutput);
}

// Call the main function
main().catch(console.error);
