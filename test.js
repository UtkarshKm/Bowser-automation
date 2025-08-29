import puppeteer from "puppeteer";

let browser;
let page;

async function takeScreenshot(step) {
	const image = await page.screenshot({encoding: "base64"});
	console.log(`📸 Screenshot after: ${step}`);
	// if you want, save or send somewhere, right now just log the length
	console.log(image.substring(0, 50) + "..."); // preview
	return image;
}

async function runAutomation() {
	browser = await puppeteer.launch({headless: false});
	page = await browser.newPage();

	// 1. Open URL
	await page.goto("https://ui.chaicode.com/auth/signup", {
		waitUntil: "networkidle2",
	});
	await takeScreenshot("open url");

	// 2. Fill first name
	await page.waitForSelector("#firstName");
	await page.click("#firstName", {clickCount: 3});
	await page.type("#firstName", "John");
	await takeScreenshot("filled firstName");

	// 3. Fill last name
	await page.click("#lastName", {clickCount: 3});
	await page.type("#lastName", "Doe");
	await takeScreenshot("filled lastName");

	// 4. Fill email
	await page.click("#email", {clickCount: 3});
	await page.type("#email", "john@example.com");
	await takeScreenshot("filled email");

	// 5. Fill password
	await page.click("#password", {clickCount: 3});
	await page.type("#password", "SecurePass123!");
	await takeScreenshot("filled password");

	// 6. Fill confirm password
	await page.click("#confirmPassword", {clickCount: 3});
	await page.type("#confirmPassword", "SecurePass123!");
	await takeScreenshot("filled confirm password");

	// 7. Submit form
	await Promise.all([
		page.waitForNavigation({waitUntil: "networkidle2"}),
		page.click('button[type="submit"]'),
	]);
	await takeScreenshot("form submitted");

	// await browser.close();
}

runAutomation();
