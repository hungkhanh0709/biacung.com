const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { once } = require('node:events');
const { createPublicationFixture } = require('./test-helpers/publication-fixture');

test('book input server serves pages without the .html extension', async (t) => {
    const fixture = createPublicationFixture(); t.after(fixture.cleanup);
    fs.writeFileSync(path.join(fixture.root, 'detail.html'), '<title>detail</title>');
    const { server } = require(path.join(fixture.root, 'script/book-input-server.js'));
    server.listen(0, '127.0.0.1'); await once(server, 'listening');
    t.after(() => new Promise(resolve => { server.closeAllConnections(); server.close(resolve); }));
    const origin = `http://127.0.0.1:${server.address().port}`;

    for (const url of ['/detail?id=test-book&edition=a', '/detail.html?id=test-book']) {
        const response = await fetch(origin + url);
        assert.equal(response.status, 200, url);
        assert.match(response.headers.get('content-type'), /^text\/html/, url);
        assert.equal(await response.text(), '<title>detail</title>', url);
    }
    assert.equal((await fetch(`${origin}/missing-page`)).status, 404);
});
