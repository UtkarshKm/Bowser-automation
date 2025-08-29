import "dotenv/config";
import {Agent, run, tool} from "@openai/agents";
import {z} from "zod";
import puppeteer from "puppeteer";

let browser;
let page;

const open_browser = tool({
	name: "open_browser",
	description:
		"Launches the browser. Must be called before any other browser action.",
	parameters: z.object({}),
	async execute() {
		if (browser) {
			return "A browser is already open.";
		}
		browser = await puppeteer.launch({
			headless: false, // Set to true for non-visual execution
			args: [
				"--disable-extensions",
				"--no-sandbox",
				"--disable-setuid-sandbox",
				"--disable-dev-shm-usage",
			],
		});
		page = await browser.newPage();
		return "Browser has been opened successfully.";
	},
});

const navigate_to_url = tool({
	name: "navigate_to_url",
	description: "Navigates to a given URL in the current browser page.",
	parameters: z.object({
		url: z.string(),
	}),
	async execute({url}) {
		if (!page) {
			throw new Error("Browser not open. Please call open_browser first.");
		}
		await page.goto(url, {waitUntil: "domcontentloaded"});
		await page.setViewport({width: 1280, height: 800});

		// Wait for the page to be fully interactive
		await page.waitForFunction(() => document.readyState === "complete", {
			timeout: 10000,
		});

		return `Successfully navigated to ${url} and the page is fully loaded.`;
	},
});

const extract_interactive_elements = tool({
	name: "extract_interactive_elements",
	description:
		"Extracts all visible input fields and buttons from the current page.",
	parameters: z.object({}),
	async execute() {
		if (!page) {
			throw new Error("Browser not open. Please call open_browser first.");
		}
		// This function runs in the browser's context
		const pageElements = await page.evaluate(() => {
			// Helper function to determine if an element is visible to the user
			function isVisible(el) {
				const style = window.getComputedStyle(el);
				const rect = el.getBoundingClientRect();
				return (
					style.display !== "none" &&
					style.visibility !== "hidden" &&
					!!(rect.top || rect.bottom || rect.width || rect.height)
				);
			}

			// Helper function to find an element's associated label text
			function getLabel(el) {
				if (el.id) {
					const label = document.querySelector(
						`label[for="${CSS.escape(el.id)}"]`
					);
					if (label?.textContent) return label.textContent.trim();
				}
				const closestLabel = el.closest("label");
				if (closestLabel?.textContent) return closestLabel.textContent.trim();
				const ariaLabel = el.getAttribute("aria-label");
				if (ariaLabel) return ariaLabel.trim();
				return null;
			}

			// Extract all potential input fields
			const inputs = Array.from(
				document.querySelectorAll("input, textarea, select")
			)
				.filter(isVisible)
				.map((el) => ({
					tag: el.tagName.toLowerCase(),
					type: el.type || el.tagName.toLowerCase(),
					id: el.id || null,
					name: el.name || null,
					placeholder: el.placeholder || null,
					label: getLabel(el),
					required: !!el.required,
				}));

			// Extract all potential buttons
			const buttons = Array.from(
				document.querySelectorAll(
					'button, input[type="submit"], [role="button"]'
				)
			)
				.filter(isVisible)
				.map((el) => ({
					tag: el.tagName.toLowerCase(),
					type: el.type || "button",
					id: el.id || null,
					text: (el.innerText || el.value || "").trim(),
					ariaLabel: el.getAttribute("aria-label") || null,
				}));

			return {inputs, buttons};
		});

		return JSON.stringify(pageElements, null, 2);
	},
});

/**
 * @tool fill_and_submit_form
 * @description Fills out form fields based on provided data and clicks a submit button.
 * @param {object} formData - An object where keys are the `id` of the input fields and values are the text to type.
 * @param {string} submitSelector - A CSS selector for the submit button to click.
 */
const fill_and_submit_form = tool({
	name: "fill_and_submit_form",
	description:
		"Fills form fields with provided data and clicks the submit button.",
	parameters: z.object({
		formData: z
			.record(z.string(), z.string())
			.describe("Object with keys as input IDs and values as data to fill."),
		submitSelector: z.string().describe("CSS selector for the submit button."),
	}),
	async execute({formData, submitSelector}) {
		if (!page) {
			throw new Error("Browser not open. Please call open_browser first.");
		}

		// Fill in all specified input fields
		for (const [fieldId, value] of Object.entries(formData)) {
			const selector = `#${fieldId}`;
			try {
				await page.waitForSelector(selector, {timeout: 3000});
				await page.type(selector, value, {delay: 50});
				console.log(`✅ Filled #${fieldId}`);
			} catch (err) {
				return `⚠️ Could not find or fill field: #${fieldId}`;
			}
		}

		// Click the submit button
		try {
			await page.waitForSelector(submitSelector, {timeout: 3000});
			await page.click(submitSelector);
			console.log(`🚀 Form submitted by clicking '${submitSelector}'!`);
		} catch {
			return `⚠️ Could not find or click the submit button with selector: ${submitSelector}`;
		}

		return "Form has been filled and submitted successfully.";
	},
});

/**
 * @tool close_browser
 * @description Closes the browser instance and cleans up resources.
 */
const close_browser = tool({
	name: "close_browser",
	description: "Closes the Puppeteer browser.",
	parameters: z.object({}),
	async execute() {
		if (browser) {
			await browser.close();
			browser = null; // Reset state
			page = null;
			return "Browser has been closed.";
		}
		return "Browser is not open.";
	},
});

// --- Agent Definition ---
const websiteAutomationAgent = new Agent({
	model: "gpt-4.1-mini", // Or another suitable model
	name: "Web Automation Agent",
	instructions: `You are a browser automation agent. Your goal is to complete tasks on a website by following a clear sequence of steps.

  **Workflow:**
  1.  **Start:** Use \`open_browser\` to launch the browser.
  2.  **Navigate:** Use \`Maps_to_url\` to go to the specified webpage.
  3.  **Analyze:** Use \`extract_interactive_elements\` to understand the form fields (inputs) and actions (buttons) available on the page. You MUST do this before attempting to fill anything.
  4.  **Execute:** Based on the user's request and the extracted elements, use \`fill_and_submit_form\`. Provide the correct input IDs for \`formData\` and a reliable CSS selector for the submit button.
  5.  **Finish:** Use \`close_browser\` to terminate the session once the task is complete.`,
	tools: [
		open_browser,
		navigate_to_url,
		extract_interactive_elements,
		fill_and_submit_form,
		close_browser,
	],
});

// --- Main Execution ---
async function main() {
	const userTask = `
    Go to https://ui.chaicode.com/auth/signup, fill out the registration form, and submit it.
    Use the following data:
    - First Name: Alex
    - Last Name: Ray
    - Email: alex.ray@example.com
    - Password: SecurePassword123!
    - Confirm Password: SecurePassword123!
  `;

	try {
		const result = await run(websiteAutomationAgent, userTask);
		console.log("\n--- Agent Run Finished ---");
		console.log("Final Output:", result.finalOutput);
		console.log("------------------------");
	} catch (error) {
		console.error("An error occurred during the agent run:", error);
	} finally {
		// Ensure the browser is closed even if the agent fails to call it
		if (browser) {
			console.log("Closing browser from finally block...");
			await browser.close();
		}
	}
}

main();
