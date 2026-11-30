#!/usr/bin/env node
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const root = path.dirname(fileURLToPath(import.meta.url));
const workflow = JSON.parse(fs.readFileSync(path.join(root, 'fitcheck-ai-wardrobe-intelligence.json'), 'utf8'));
const fixtures = JSON.parse(fs.readFileSync(path.join(root, 'sample-requests.json'), 'utf8')).cases;
const nodesByName = new Map(workflow.nodes.map(node => [node.name, node]));
const expectedNodeNames = [
  'Fitcheck Outfit Request', 'Validate & Normalize Request', 'Request Valid?',
  'Build Validation Error', 'Return 400 Validation Error', 'Ask About Mourning Customs?',
  'Prepare Customs Follow-up', 'Return Customs Question', 'Prepare Occasion-Aware Styling Brief',
  'AI Stylist — Outfit Recommendations', 'OpenAI Chat Model — Attach Credential',
  'Parse AI JSON & Verify Owned Items', 'Return Outfit Recommendations',
  'Build AI Error Response', 'Return 502 Styling Error',
];
assert.equal(workflow.active, false, 'Portable export must remain inactive until configured');
assert.equal(workflow.nodes.length, expectedNodeNames.length);
for (const name of expectedNodeNames) assert.ok(nodesByName.has(name), `Missing node: ${name}`);
assert.equal(new Set(workflow.nodes.map(node => node.id)).size, workflow.nodes.length, 'Node IDs must be unique');
assert.equal(new Set(workflow.nodes.map(node => node.name)).size, workflow.nodes.length, 'Node names must be unique');
const webhook = nodesByName.get('Fitcheck Outfit Request');
assert.equal(webhook.parameters.httpMethod, 'POST');
assert.equal(webhook.parameters.path, 'fitcheck-ai-wardrobe');
assert.equal(webhook.parameters.authentication, 'headerAuth');
assert.ok(webhook.notes.includes('Aastha'));
assert.ok(workflow.nodes.every(node => node.credentials === undefined), 'Portable workflow must not bind any credential IDs');
let edgeCount = 0;
const nodeNames = new Set(workflow.nodes.map(node => node.name));
for (const destinations of Object.values(workflow.connections)) for (const outputGroups of Object.values(destinations)) for (const branches of outputGroups) for (const edge of branches) {
  assert.ok(nodeNames.has(edge.node), `Connection points to missing node ${edge.node}`);
  edgeCount++;
}
assert.ok(edgeCount >= 15, `Expected a connected branch graph, got ${edgeCount} edges`);
for (const node of workflow.nodes) if (typeof node.parameters?.jsCode === 'string') assert.doesNotThrow(() => new Function('$json', '$', '$input', node.parameters.jsCode), `${node.name} JavaScript must parse`);
assert.ok(workflow.connections['OpenAI Chat Model — Attach Credential']?.ai_languageModel?.[0]?.[0]?.node === 'AI Stylist — Outfit Recommendations', 'AI model sub-node must attach to the chain');
assert.equal(nodesByName.get('Return 400 Validation Error').parameters.options.responseCode, 400);
assert.equal(nodesByName.get('Return Customs Question').parameters.options.responseCode, 200);
assert.equal(nodesByName.get('Return Outfit Recommendations').parameters.options.responseCode, 200);
assert.equal(nodesByName.get('Return 502 Styling Error').parameters.options.responseCode, 502);

const categories = new Set(['tops','bottoms','dresses-one-pieces','ethnic-wear','layers','footwear','accessories','bags']);
const occasions = new Set(['college','office','interview','casual','wedding','ceremony','party','birthday','date','festival','vacation','formal','funeral','other']);
assert.equal(fixtures.length, 11, 'Keep all 11 requested/curated scenarios');
const normalize = nodesByName.get('Validate & Normalize Request').parameters.jsCode;
const askCustoms = nodesByName.get('Prepare Customs Follow-up').parameters.jsCode;
const prepareBrief = nodesByName.get('Prepare Occasion-Aware Styling Brief').parameters.jsCode;
const parseResult = nodesByName.get('Parse AI JSON & Verify Owned Items').parameters.jsCode;
const runNode = (code, json, lookups = {}) => new Function('$json', '$', '$input', code)(json, name => ({ first: () => ({ json: lookups[name] }) }), {});
const normalized = fixtures.map(fixture => {
  const result = runNode(normalize, { body: fixture });
  assert.equal(result.length, 1, `${fixture.testCase} must yield one normalization item`);
  return { fixture, context: result[0].json };
});
for (const { fixture, context } of normalized.filter(x => x.fixture.testCase !== 'invalid-legacy-category')) {
  assert.equal(context.valid, true, `${fixture.testCase} must validate`);
  assert.ok(occasions.has(context.occasion), `Unsupported fixture occasion: ${context.occasion}`);
  assert.ok(context.requestId, `${fixture.testCase} requestId must be present`);
  assert.equal(typeof context.style, 'string');
  assert.equal(typeof context.preferences, 'object');
  assert.ok(context.wardrobeItems.length >= 1 && context.wardrobeItems.length <= 80);
  for (const item of context.wardrobeItems) {
    assert.ok(categories.has(item.category), `${fixture.testCase}: invalid category ${item.category}`);
    assert.ok(item.imageUrl === null || item.imageUrl.startsWith('https://'));
    assert.ok(!Object.hasOwn(item, 'privateKey'));
  }
}
const invalid = normalized.find(x => x.fixture.testCase === 'invalid-legacy-category');
assert.equal(invalid.context.valid, false, 'Unsupported legacy category must be rejected');
const duplicateFixture = structuredClone(fixtures[0]);
duplicateFixture.wardrobeItems[1].id = duplicateFixture.wardrobeItems[0].id;
assert.equal(runNode(normalize, { body: duplicateFixture })[0].json.valid, false, 'duplicate IDs must be rejected');
const httpImageFixture = structuredClone(fixtures[0]);
httpImageFixture.wardrobeItems[0].imageUrl = 'http://not-https.invalid/item.webp';
assert.equal(runNode(normalize, { body: httpImageFixture })[0].json.valid, false, 'non-HTTPS image URL must be rejected');
const funeral = normalized.find(x => x.fixture.testCase === 'funeral-customs-question');
assert.equal(funeral.context.needsCustoms, true);
const followUp = runNode(askCustoms, funeral.context)[0].json.response;
assert.deepEqual(followUp.outfits, []);
assert.ok(followUp.followUpQuestion.length > 20);
assert.equal(followUp.requestId, funeral.context.requestId);
assert.equal(normalized.find(x => x.fixture.testCase === 'funeral-customs-explicit').context.needsCustoms, false);
const wedding = normalized.find(x => x.fixture.testCase === 'wedding-mixed-30').context;
assert.equal(wedding.wardrobeItems.length, 30);
assert.ok(runNode(prepareBrief, wedding)[0].json.aiPrompt.includes('DIVERSITY'));
assert.ok(runNode(prepareBrief, wedding)[0].json.aiPrompt.includes('Never invent clothes'));
assert.ok(normalized.find(x => x.fixture.testCase === 'wedding-only-ethnic').context.wardrobeItems.every(item => item.category === 'ethnic-wear'));
assert.ok(normalized.find(x => x.fixture.testCase === 'college-only-separates').context.wardrobeItems.every(item => ['tops','bottoms','footwear'].includes(item.category)));
const actualWardrobe = wedding.wardrobeItems;
const id = name => { const item = actualWardrobe.find(x => x.id === name); assert.ok(item, `Missing demo fixture item ${name}`); return item.id; };
const makeLook = (title, itemIds, more = {}) => ({ title, summary: 'Test combination', stylingReason: 'Fixture reason', occasionSuitability: 'Suitable for this request', colorStory: 'Balanced colours', itemIds, alternatives: [], ...more });
const modelOutfits = [
  makeLook('tailored', [id('demo-white-shirt'), id('demo-black-trousers'), id('demo-loafers')]),
  makeLook('same-core-new-accessory', [id('demo-white-shirt'), id('demo-black-trousers'), id('demo-loafers'), id('demo-watch')]),
  makeLook('rosewood', [id('demo-silk-blouse'), id('demo-satin-skirt'), id('demo-black-heels')]),
  makeLook('one-piece', [id('demo-floral-dress'), id('demo-sandals')]),
];
const prepared = runNode(prepareBrief, wedding)[0].json;
const response = runNode(parseResult, { text: JSON.stringify({ outfits: modelOutfits }) }, { 'Prepare Occasion-Aware Styling Brief': prepared })[0].json.response;
assert.equal(response.success, true);
assert.equal(response.requestId, wedding.requestId);
assert.equal(response.outfits.length, 3, 'Accessory-only variants must be filtered');
for (const outfit of response.outfits) {
  assert.ok(outfit.title && outfit.summary && outfit.stylingReason);
  assert.deepEqual(outfit.items.map(item => item.id).sort(), [...outfit.itemIds].sort());
  for (const item of outfit.items) {
    const source = actualWardrobe.find(owned => owned.id === item.id);
    assert.equal(item.name, source.name);
    assert.equal(item.category, source.category);
    assert.equal(item.imageUrl, source.imageUrl, 'photo URL must come from the selected request item');
  }
}
const signatures = response.outfits.map(outfit => outfit.itemIds.filter(itemId => ['tops','bottoms','dresses-one-pieces','ethnic-wear','layers'].includes(actualWardrobe.find(item => item.id === itemId).category)).sort().join('|'));
assert.equal(new Set(signatures).size, signatures.length);
assert.throws(() => runNode(parseResult, { text: JSON.stringify({ outfits: [makeLook('unknown', ['not-owned'])] }) }, { 'Prepare Occasion-Aware Styling Brief': prepared }), /not in this wardrobe/);
assert.throws(() => runNode(parseResult, { text: JSON.stringify({ outfits: [makeLook('accessory-only', [id('demo-watch')])] }) }, { 'Prepare Occasion-Aware Styling Brief': prepared }), /complete owned one-piece/);
assert.throws(() => runNode(parseResult, { text: JSON.stringify({ outfits: [makeLook('dupatta-alone', [id('demo-dupatta')])] }) }, { 'Prepare Occasion-Aware Styling Brief': prepared }), /complete owned one-piece/);

console.log(`PASS: ${workflow.nodes.length} nodes, ${edgeCount} connected edges, ${workflow.nodes.filter(node => node.parameters?.jsCode).length} JavaScript Code nodes.`);
console.log(`PASS: ${fixtures.length} scenario payloads on stylePreferences/wardrobeItems contract, all 14 occasion rules, photos, duplicate ID rejection and funeral follow-up.`);
console.log('PASS: outfits[].items photos are rehydrated from selected owned items; duplicate core combinations/accessory-only looks and unknown IDs are rejected.');
console.log('OFFLINE ONLY: This suite does not contact n8n, invoke an AI model, or perform a live webhook request.');
