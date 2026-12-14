import test from 'node:test';
import assert from 'node:assert/strict';
globalThis.HTMLElement = class {};
globalThis.customElements = { get: () => true };
const { CStateWidget, selectStatus } = await import('../cstate-widget.mjs');

test('invalid first loads and refreshes emit errors without replacing last-good data', async () => {
  const previous = { fetch: globalThis.fetch, document: globalThis.document };
  try {
    globalThis.document = { baseURI: 'https://host.example.test/' };
    let response = { is: 'issues', pages: [] };
    globalThis.fetch = async () => ({ ok: true, json: async () => response });
    const events = [], widget = Object.create(CStateWidget.prototype);
    widget.getAttribute = () => 'https://status.example.test/index.json';
    widget.isConnected = true;
    widget.render = () => {};
    widget.dispatchEvent = event => events.push(event.type);
    await widget.refresh();
    assert.match(widget.feedError, /homepage feed/);
    assert.equal(widget.payload, undefined);
    assert.deepEqual(events, ['cstate:error']);
    response = { summaryStatus: 'down', systems: [], records: [] };
    await widget.refresh();
    const lastGood = widget.payload, receivedAt = widget.receivedAt;
    assert.equal(widget.feedError, null);
    assert.equal(events.at(-1), 'cstate:load');
    response = { is: 'issues', pages: [] };
    await widget.refresh();
    assert.equal(widget.payload, lastGood);
    assert.equal(widget.receivedAt, receivedAt);
    assert.match(widget.feedError, /root index.json/);
    assert.equal(events.at(-1), 'cstate:error');
    assert.equal(events.filter(event => event === 'cstate:load').length, 1);
  } finally { Object.assign(globalThis, previous); }
});

test('content revisions change dismissal identity when title, timestamp and status stay the same', () => {
  const incident = { title: 'API outage', severity: 'down', permalink: 'https://status.example.test/issues/api/', lastMod: '2026-01-01T00:00:00Z', contentRevision: 'investigation' };
  const feed = item => ({ summaryStatus: 'down', systems: [{ unresolvedIssues: [item] }] });
  const before = selectStatus(feed(incident)).key;
  assert.equal(selectStatus(feed({ ...incident })).key, before);
  assert.notEqual(selectStatus(feed({ ...incident, contentRevision: 'mitigation' })).key, before);
  assert.ok(selectStatus(feed({ ...incident, contentRevision: undefined })).key.includes(incident.lastMod), 'Older status pages keep their timestamp fallback');
});
