import assert from 'node:assert/strict';
import { findBrowserExecutable, printHtmlToPdf } from '../src/services/dossierPdfServer';

const browser = findBrowserExecutable();
assert.ok(browser, 'no browser found');
console.log('browser:', browser);
const pdf = await printHtmlToPdf('<html><body><h1>Hello</h1><p>PDF endpoint smoke test.</p></body></html>');
assert.ok(pdf.length > 1000, `pdf too small: ${pdf.length}`);
assert.equal(pdf.subarray(0, 4).toString(), '%PDF', 'not a PDF');
console.log('PDF bytes:', pdf.length, 'header OK');
