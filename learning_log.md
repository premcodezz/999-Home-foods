# Mistakes and Corrections Log

This file serves as a learning log documenting the issues encountered and how they were resolved during the development of the billing dashboard.

## 1. Google Sheets Live Catalog Fetching
- **Mistake:** Initially tried using Google Apps Script (GAS) as a proxy to fetch data from the spreadsheet. This added unnecessary complexity and potential CORS/Auth issues.
- **Correction:** Switched to publishing the Google Sheet directly as a CSV and fetching from the direct CSV URL. This approach is much faster, more reliable, and requires no intermediate backend script.

## 2. CSV Parsing Newline Bug
- **Mistake:** The CSV string was being split using an escaped string literal `csvText.split('\\n')`, which either failed to match actual newlines or didn't account for Windows carriage returns (`\r\n`).
- **Correction:** Updated the split logic to use a regular expression `csvText.split(/\r?\n/)` to robustly handle both Unix (LF) and Windows (CRLF) line endings.

## 3. Browser Caching Issues
- **Mistake:** The browser aggressively cached `app.js`, meaning that updates to the JavaScript code were not immediately reflected in the browser without a hard refresh.
- **Correction:** Implemented cache-busting by appending a version query parameter to the script source in `index.html` (e.g., `<script src="app.js?v=20"></script>`).

## 4. Blank PDF Generation (CSS `display: none`)
- **Mistake:** Used `html2pdf.js` to generate a PDF from a hidden HTML template element styled with `display: none;`. Because elements with `display: none` have zero dimensions, `html2canvas` rendered a completely blank PDF.
- **Correction:** Temporarily fixed by using off-screen absolute positioning (`position: absolute; left: -9999px; top: -9999px;`) so the element retains its dimensions without being visible to the user.

## 5. Mobile Compatibility for PDF Generation
- **Mistake:** Relying on `html2pdf.js` and `html2canvas` to render HTML into a canvas and then into a PDF proved to be buggy and unreliable, especially on mobile devices where rendering contexts or memory limits can cause blank pages.
- **Correction:** Completely replaced `html2pdf.js` with native `jsPDF` and `jsPDF-AutoTable`. Instead of taking a screenshot of an HTML element, the PDF is now drawn natively using vector graphics and text APIs, which is much more robust, faster, and mobile-friendly.
