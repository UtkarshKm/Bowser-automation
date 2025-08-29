// form_filler.js
import puppeteer from "puppeteer";

export async function fillForm(url, userData) {
	const browser = await puppeteer.launch({headless: false});
	const page = await browser.newPage();
	await page.goto(url, {waitUntil: "networkidle2"});

	// Fill inputs using userData keys = input ids
	for (const [fieldId, value] of Object.entries(userData)) {
		const selector = `#${fieldId}`;
		try {
			await page.waitForSelector(selector, {timeout: 2000});
			await page.type(selector, value, {delay: 50});
			console.log(`✅ Filled ${fieldId}`);
		} catch (err) {
			console.log(`⚠️ Could not fill field: ${fieldId}`);
		}
	}

	// Click submit
	try {
		await page.click('button[type="submit"]');
		console.log("🚀 Form submitted!");
	} catch {
		console.log("⚠️ No submit button found");
	}

	await browser.close();
}

// Example usage
const userData = {
	firstName: "Utkarsh",
	lastName: "Kumawat",
	email: "utkarsh@example.com",
	password: "StrongPassword123",
	confirmPassword: "StrongPassword123",
};

fillForm("https://ui.chaicode.com/auth/signup", userData);
