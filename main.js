// import puppeteer from "puppeteer";

// (async () => {
// 	// Launch the browser and open a new blank page
// 	const browser = await puppeteer.launch({
// 		headless: false,
// 	});
// 	const page = await browser.newPage();

// 	// Navigate the page to the signup URL
// 	await page.goto("https://ui.chaicode.com/auth/signup");

// 	// Set screen size
// 	await page.setViewport({width: 1080, height: 1024});

// 	// Extract all input fields from the page and log them in the console
// 	const inputFields = await page.evaluate(() => {
// 		const inputs = Array.from(document.querySelectorAll('input, textarea, select'));
// 		return inputs.map(input => ({
// 			tagName: input.tagName.toLowerCase(),
// 			type: input.type || null,
// 			name: input.name || null,
// 			id: input.id || null,
// 			className: input.className || null,
// 			placeholder: input.placeholder || null,
// 			required: input.required || false,
// 		}));
// 	});
// 	console.log("Extracted input fields:", inputFields);

	
// 	await browser.close();
// })();

import puppeteer from "puppeteer";

(async () => {
	// Launch the browser and open a new blank page
	const browser = await puppeteer.launch({
		headless: false,
	});
	const page = await browser.newPage();

	// Navigate the page to the signup URL
	await page.goto("https://ui.chaicode.com/auth/signup", { 
		waitUntil: "networkidle2" 
	});

	// Set screen size
	await page.setViewport({width: 1080, height: 1024});

	// Wait for page to be ready
	

	// Extract input fields using locators
	console.log("Extracting input fields with locators...");
	const inputLocator = page.locator('input, textarea, select');
	
	const inputFields = await inputLocator.evaluateAll(inputs => {
		return inputs.map(input => ({
			tagName: input.tagName.toLowerCase(),
			type: input.type || null,
			name: input.name || null,
			id: input.id || null,
			className: input.className || null,
			placeholder: input.placeholder || null,
			required: input.required || false,
			value: input.value || null,
			disabled: input.disabled || false,
			visible: input.offsetParent !== null,
		}));
	});
	console.log("Extracted input fields:", inputFields);

	// Find the Create Account button using multiple strategies
	console.log("Finding Create Account button...");
	
	// Strategy 1: Look for submit buttons within forms
	const formSubmitButtons = await page.locator('form button[type="submit"], form input[type="submit"]').evaluateAll(buttons => {
		return buttons.map(button => ({
			tagName: button.tagName.toLowerCase(),
			type: button.type,
			name: button.name || null,
			id: button.id || null,
			className: button.className || null,
			text: button.innerText?.trim() || button.value || null,
			disabled: button.disabled || false,
			visible: button.offsetParent !== null,
			formAction: button.form ? button.form.action : null,
			formMethod: button.form ? button.form.method : null,
		}));
	});
	console.log("Form submit buttons:", formSubmitButtons);

	// Strategy 2: Look for buttons with signup/account creation related text
	const signupButtons = await page.evaluate(() => {
		const buttons = Array.from(document.querySelectorAll('button, input[type="submit"], input[type="button"]'));
		const signupKeywords = ['create', 'account', 'signup', 'sign up', 'register', 'join', 'submit'];
		
		return buttons
			.filter(button => {
				const text = (button.innerText || button.value || '').toLowerCase();
				return signupKeywords.some(keyword => text.includes(keyword));
			})
			.map(button => ({
				tagName: button.tagName.toLowerCase(),
				type: button.type || null,
				name: button.name || null,
				id: button.id || null,
				className: button.className || null,
				text: button.innerText?.trim() || button.value || null,
				disabled: button.disabled || false,
				visible: button.offsetParent !== null,
				boundingBox: button.getBoundingClientRect(),
			}));
	});
	console.log("Signup-related buttons:", signupButtons);

	// Strategy 3: Look for the primary submit button (usually the main CTA)
	const primarySubmitButton = await page.locator('button[type="submit"]:not([disabled]), input[type="submit"]:not([disabled])').evaluateAll(buttons => {
		return buttons
			.filter(button => button.offsetParent !== null) // Only visible buttons
			.map(button => ({
				tagName: button.tagName.toLowerCase(),
				type: button.type,
				name: button.name || null,
				id: button.id || null,
				className: button.className || null,
				text: button.innerText?.trim() || button.value || null,
				disabled: button.disabled || false,
				isPrimary: button.classList.contains('primary') || button.classList.contains('btn-primary') || button.classList.contains('submit'),
			}));
	});
	console.log("Primary submit buttons:", primarySubmitButton);

	// Strategy 4: Check for ARIA labels and roles
	const ariaButtons = await page.locator('[role="button"], [aria-label*="create" i], [aria-label*="signup" i], [aria-label*="account" i]').evaluateAll(elements => {
		return elements
			.filter(el => el.offsetParent !== null)
			.map(el => ({
				tagName: el.tagName.toLowerCase(),
				id: el.id || null,
				className: el.className || null,
				text: el.innerText?.trim() || el.textContent?.trim() || null,
				role: el.getAttribute('role'),
				ariaLabel: el.getAttribute('aria-label'),
				ariaDescription: el.getAttribute('aria-description'),
			}));
	});
	console.log("ARIA buttons with account creation labels:", ariaButtons);

	// Strategy 5: Find the most likely create account button by combining criteria
	console.log("Finding the most likely Create Account button...");
	try {
		const createAccountButton = page.locator('button[type="submit"], input[type="submit"]');
		await createAccountButton.first().waitFor({ state: 'visible', timeout: 5000 });
		
		const buttonDetails = await createAccountButton.first().evaluate(btn => {
			const rect = btn.getBoundingClientRect();
			return {
				tagName: btn.tagName.toLowerCase(),
				type: btn.type,
				id: btn.id,
				className: btn.className,
				text: btn.innerText?.trim() || btn.value,
				disabled: btn.disabled,
				visible: btn.offsetParent !== null,
				position: {
					x: rect.left,
					y: rect.top,
					width: rect.width,
					height: rect.height
				},
				selectors: {
					byId: btn.id ? `#${btn.id}` : null,
					byClass: btn.className ? `.${btn.className.split(' ').join('.')}` : null,
					byText: btn.innerText?.trim() ? `::-p-text(${btn.innerText.trim()})` : null,
					byType: `[type="${btn.type}"]`
				}
			};
		});
		
		console.log("Most likely Create Account button:", buttonDetails);
		
		// Test if button is clickable
		const isClickable = await createAccountButton.first().isEnabled();
		console.log("Button is clickable:", isClickable);
		
	} catch (error) {
		console.log("Could not find Create Account button:", error.message);
	}

	await browser.close();
})();