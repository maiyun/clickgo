import assert from 'node:assert/strict';
import { postResponseEventStream } from '../../lib/tool/helper.js';

function createStreamResponse(chunks, headers = { 'content-type': 'text/event-stream; charset=utf-8' }, status = 200) {
    const encoder = new TextEncoder();
    let idx = 0;
    const body = new ReadableStream({
        pull(controller) {
            if (idx < chunks.length) {
                controller.enqueue(encoder.encode(chunks[idx++]));
            }
            else {
                controller.close();
            }
        },
    });
    return new Response(body, { status, headers });
}

// --- 1. Full WHATWG SSE parsing, custom headers/credentials forwarding, comment heartbeat & lastEventId ---
{
    let seenUrl = '';
    let seenHeaders = null;
    let seenCredentials = '';
    const originalFetch = globalThis.fetch;
    globalThis.fetch = async (url, init) => {
        seenUrl = String(url);
        seenHeaders = new Headers(init?.headers);
        seenCredentials = init?.credentials ?? '';
        return createStreamResponse([
            ': ping\n\n',
            'event: text_delta\nid: 1\ndata: {"delta":"Hel',
            'lo"}\n\n',
            'event: multi\nid: 2\nretry: 1500\ndata: line1\ndata: line2\n\n',
            'data: {"choices":[{"delta":{"content":"!"}}]}\n\n',
        ]);
    };

    try {
        const events = [];
        const legacyChunks = [];
        let started = false;
        let endInfo = null;
        await new Promise((resolve) => {
            postResponseEventStream('/api/ai/chat/stream', { uid: 'c1' }, {
                init: {
                    credentials: 'omit',
                    headers: { 'X-Session': 'sess_123' },
                },
                onStart: () => {
                    started = true;
                },
                onEvent: (ev) => {
                    events.push(ev);
                },
                onData: (chunk) => {
                    legacyChunks.push(chunk);
                },
                onEnd: (info) => {
                    endInfo = info;
                    resolve();
                },
            });
        });

        assert.equal(seenUrl, '/api/ai/chat/stream');
        assert.equal(seenCredentials, 'omit');
        assert.equal(seenHeaders.get('x-session'), 'sess_123');
        assert.equal(seenHeaders.get('content-type'), 'application/json');
        assert.equal(seenHeaders.get('accept'), 'text/event-stream');
        assert.equal(started, true);
        assert.equal(events.length, 3, 'comment heartbeat frame must be ignored');
        assert.equal(events[0].event, 'text_delta');
        assert.equal(events[0].id, '1');
        assert.deepEqual(events[0].json, { delta: 'Hello' });
        assert.equal(events[1].event, 'multi');
        assert.equal(events[1].data, 'line1\nline2');
        assert.equal(events[1].retry, 1500);
        assert.deepEqual(legacyChunks, ['line1\nline2', '!']);
        assert.deepEqual(endInfo, { aborted: false, lastEventId: '2' });
    }
    finally {
        globalThis.fetch = originalFetch;
    }
}

// --- 2. Non-2xx / JSON auth error triggers onError with parsed JSON body ---
{
    const originalFetch = globalThis.fetch;
    globalThis.fetch = async () => new Response(
        JSON.stringify({ result: -401, msg: 'Session expired' }),
        { status: 401, headers: { 'content-type': 'application/json' } }
    );
    try {
        let seenErr = null;
        let endInfo = null;
        await new Promise((resolve) => {
            postResponseEventStream('/api/ai/chat/stream', {}, {
                onError: (err) => {
                    seenErr = err;
                },
                onEnd: (info) => {
                    endInfo = info;
                    resolve();
                },
            });
        });
        assert.ok(seenErr);
        assert.equal(seenErr.status, 401);
        assert.deepEqual(seenErr.json, { result: -401, msg: 'Session expired' });
        assert.equal(endInfo.aborted, false);
    }
    finally {
        globalThis.fetch = originalFetch;
    }
}

// --- 3. Explicit abort marks aborted=true and does not fire onError/onTimeout ---
{
    const originalFetch = globalThis.fetch;
    globalThis.fetch = async (_url, init) => new Promise((_resolve, reject) => {
        init?.signal?.addEventListener('abort', () => {
            const err = new Error('aborted');
            err.name = 'AbortError';
            reject(err);
        }, { once: true });
    });
    try {
        let errorFired = false;
        let timeoutFired = false;
        let endInfo = null;
        await new Promise((resolve) => {
            const ac = postResponseEventStream('/api/ai/chat/stream', {}, {
                onError: () => {
                    errorFired = true;
                },
                onTimeout: () => {
                    timeoutFired = true;
                },
                onEnd: (info) => {
                    endInfo = info;
                    resolve();
                },
            });
            setTimeout(() => ac.abort(), 15);
        });
        assert.equal(errorFired, false);
        assert.equal(timeoutFired, false);
        assert.equal(endInfo.aborted, true);
    }
    finally {
        globalThis.fetch = originalFetch;
    }
}

console.log('tool-sse tests passed.');
