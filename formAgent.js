// form_agent.js
import puppeteer from "puppeteer";

// Step 1: Extract form inputs + buttons
async function extractFormElements(page) {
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
}

// Step 2: Fill form fields with 1s delay
async function fillForm(page, formElements, userData) {
	for (const input of formElements.inputs) {
		const fieldId = input.id;
		if (fieldId && userData[fieldId]) {
			const selector = `#${fieldId}`;
			try {
				await page.waitForSelector(selector, {timeout: 2000});
				await page.type(selector, userData[fieldId], {delay: 100}); // typing delay per char
				console.log(`✅ Filled ${fieldId}`);

				// 👀 wait 1 second before moving to next field
				await new Promise((r) => setTimeout(r, 1000));
			} catch {
				console.log(`⚠️ Could not fill ${fieldId}`);
			}
		}
	}

	// Click submit button
	const submitBtn = formElements.buttons.find(
		(btn) => btn.type === "submit" || btn.text.toLowerCase().includes("create")
	);
	if (submitBtn) {
		try {
			await page.click("button[type='submit']");
			console.log("🚀 Form submitted!");
		} catch {
			console.log("⚠️ Submit button not found");
		}
	}
}

// Step 3: Agent workflow
async function runAgent(url, userData) {
	const browser = await puppeteer.launch({headless: false});
	const page = await browser.newPage();
	await page.goto(url, {waitUntil: "networkidle2"});
	await page.setViewport({width: 1080, height: 1024});

	const formElements = await extractFormElements(page);
	console.log("📋 Extracted:", formElements);

	await fillForm(page, formElements, userData);

	// await browser.close();
}

// Example user data
const userData = {
	firstName: "Utkarsh",
	lastName: "Kumawat",
	email: "utkarsh@example.com",
	password: "StrongPassword123",
	confirmPassword: "StrongPassword123",
};

// Run agent
runAgent("https://ui.chaicode.com/auth/signup", userData);
