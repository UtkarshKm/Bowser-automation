// form_extractor_puppeteer.js
import "dotenv/config";
import puppeteer from "puppeteer";

(async () => {
	const browser = await puppeteer.launch({
		headless: false,
		args: ["--disable-extensions", "--disable-file-system"],
	});
	const page = await browser.newPage();

	const url = "https://ui.chaicode.com/auth/signup";
	console.log(`Navigating to ${url}...`);
	await page.goto(url, {waitUntil: "domcontentloaded"});

	// Replace waitForTimeout with page.waitForFunction (modern approach)
	await page.waitForFunction(() => true, {timeout: 500});

	// Extract input fields
	const inputFields = await page.$$eval("input, textarea, select", (els) => {
		function isVisible(el) {
			const style = window.getComputedStyle(el);
			const rect = el.getBoundingClientRect();
			return (
				style.display !== "none" &&
				style.visibility !== "hidden" &&
				rect.width > 0 &&
				rect.height > 0
			);
		}

		function getLabel(el) {
			if (el.id) {
				const lbl = document.querySelector(`label[for="${CSS.escape(el.id)}"]`);
				if (lbl?.textContent) return lbl.textContent.trim();
			}
			const wrap = el.closest("label");
			if (wrap?.textContent) return wrap.textContent.trim();
			const aria = el.getAttribute("aria-label");
			if (aria) return aria.trim();
			const labelledBy = el.getAttribute("aria-labelledby");
			if (labelledBy) {
				return labelledBy
					.split(/\s+/)
					.map((id) => document.getElementById(id)?.textContent?.trim())
					.filter(Boolean)
					.join(" ");
			}
			return null;
		}

		return els.map((el) => {
			const rect = el.getBoundingClientRect();
			return {
				tag: el.tagName.toLowerCase(),
				type: el.type || el.tagName.toLowerCase(),
				name: el.name || null,
				id: el.id || null,
				placeholder: el.placeholder || null,
				required: !!el.required,
				disabled: !!el.disabled,
				value: el.value || "",
				label: getLabel(el),
				visible: isVisible(el),
				position: {
					x: rect.x,
					y: rect.y,
					width: rect.width,
					height: rect.height,
				},
			};
		});
	});

	// Extract buttons and similar hook elements
	const buttons = await page.$$eval(
		'button, input[type="submit"], input[type="button"], [role="button"]',
		(els) => {
			function isVisible(el) {
				const style = window.getComputedStyle(el);
				const rect = el.getBoundingClientRect();
				return (
					style.display !== "none" &&
					style.visibility !== "hidden" &&
					rect.width > 0 &&
					rect.height > 0
				);
			}

			return els.map((el) => {
				const rect = el.getBoundingClientRect();
				return {
					tag: el.tagName.toLowerCase(),
					type: el.type || el.tagName.toLowerCase(),
					name: el.name || null,
					id: el.id || null,
					text: (el.innerText || el.value || "").trim(),
					ariaLabel: el.getAttribute("aria-label") || null,
					visible: isVisible(el),
					position: {
						x: rect.x,
						y: rect.y,
						width: rect.width,
						height: rect.height,
					},
				};
			});
		}
	);

	console.log("\nExtracted input fields:", inputFields);
	console.log("\nExtracted buttons:", buttons);

	await browser.close();
})();
