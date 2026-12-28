import {HOLD_WAIT, LOAD_WAIT, NETWORK_URL, NOISY_UPDATE_KEYS} from '../constants.js';
import {wait} from '../test.js';
import {TabsTest, sceneUrl, withContainer} from '../tabs.js';
import {extensions} from '../management.js';

export const note = `Round 21 - the FIRST load of a new tab: in which order the add-on hears about it.
STG gives a tab its group in tabs.onCreated and decides about the container and the catch rules in
webRequest.onBeforeRequest of the same first load, so the order of the two events and the distance
between them is all its request handler may rely on. Every test prints one timeline: tabs.onCreated
with the url and status the event carries, webRequest.onBeforeRequest from a BLOCKING listener
without a window filter, the resolve of the call that made the tab, and tabs.onUpdated {url, status}.
The request listener probes the tab before it lets the request go: tabs.get, then
sessions.setTabValue with how long it took, and after the load the value is read back with
sessions.getTabValue. A tab made by tabs.create with an http url (R21.01). The same while the
listener keeps holding the request for ${HOLD_WAIT} ms after the probe, to see whether tabs.onCreated
and the resolve of tabs.create still arrive during the hold (R21.02). window.open from a page of the
add-on (R21.03). Two MANUAL tests, a middle-click on a link in a page of the add-on (R21.04) and on
the only link of a web page (R21.05). In the manual tests the clock starts at the question, so only
the distances between events mean anything. The CONTAINER of a new tab the add-on did not make, read
at tabs.onCreated, in the first request and after the load, and its OPENER, read at tabs.onCreated
and after the load: window.open from a page of the add-on in
no container and from one in a container (R21.06); MANUAL, a middle-click on the only link of a web
page in no container and of one in a container (R21.07); MANUAL, Ctrl+T while the active tab is in no
container and while it is in a container (R21.08). MANUAL, Ctrl+T once more for the URL of the new
tab: what the tab tells at tabs.onCreated, in its tabs.onUpdated and once it has come to rest, next to
the page browserSettings.newTabPageOverride names as the new tab page; the test is meant for a profile
where another add-on replaces the new tab page, and runs in a clean one as well (R21.09). The uuid of
an extension is never printed. The listener has no window filter on purpose, so a
main-frame load in any other window shows up in the events as unknownN and is held like the rest.
Needs the webRequest, webRequestBlocking and <all_urls> permissions of the manifest.`;

const LINK_URL = browser.runtime.getURL('link.html');
const PROBE_KEY = 'probe';
const PROBE_VALUE = 'set from onBeforeRequest';
const WATCH = ['tabs.onCreated', 'tabs.onUpdated'];
const UPDATED_KEYS = ['url', 'status'];

const EXTENSION_PROTOCOL = 'moz-extension:';
const NEW_TAB_PAGE = 'about:newtab';
const EXTENSION_UUID = /(?<=moz-extension:\/\/)[0-9a-f-]{36}/g;
const OWN_ORIGIN = browser.runtime.getURL('');
const OWN_UUID = new URL(OWN_ORIGIN).host;

const short = url => url.length > 60 ? `${url.slice(0, 57)}...` : url;

// the uuid of an extension never reaches a report
function maskUuids(text) {
    return text.replace(EXTENSION_UUID, uuid => {
        if (uuid === OWN_UUID) {
            return '<own uuid>';
        }

        return '<other uuid>';
    });
}

class FirstLoadTest extends TabsTest {
    constructor(options) {
        super(options);

        this.createdSeen = new Set();
        this.marks = new Map();
        this.held = [];
        this.requestIds = new Map();
        this.firstRequest = new Map();
        this.bornIn = new Map();
        this.bornWithOpener = new Map();
        this.bornOn = new Map();
    }

    mark(tabId, event) {
        const marks = this.marks.get(tabId) ?? new Map();

        if (!marks.has(event)) {
            marks.set(event, this.ms());
        }

        this.marks.set(tabId, marks);
    }

    eventFormatters() {
        return {
            ...super.eventFormatters(),
            'tabs.onCreated': ([tab]) => {
                if (tab.windowId !== this.win) {
                    return null;
                }

                this.createdSeen.add(tab.id);
                this.bornIn.set(tab.id, tab.cookieStoreId);
                this.bornWithOpener.set(tab.id, tab.openerTabId);
                this.bornOn.set(tab.id, {url: tab.url, status: tab.status});
                this.mark(tab.id, 'tabs.onCreated');

                return () => `${this.known(tab.id)}  index:${tab.index} url:${short(tab.url)} status:${tab.status}`;
            },
            'tabs.onUpdated': ([tabId, changeInfo, tab], {updatedKeys}) => {
                if (tab.windowId !== this.win) {
                    return null;
                }

                const keys = Object.keys(changeInfo).filter(key => {
                    return updatedKeys ? updatedKeys.includes(key) : !NOISY_UPDATE_KEYS.includes(key);
                });

                if (!keys.length) {
                    this.data.dropped++;
                    return null;
                }

                const shown = keys.map(key => `${key}: ${key === 'url' ? short(changeInfo[key]) : changeInfo[key]}`);

                return () => `${this.known(tabId)}  {${shown.join(', ')}}`;
            },
        };
    }

    listenRequests({hold = 0} = {}) {
        this.require('webRequest API present', Boolean(browser.webRequest?.onBeforeRequest), 'the webRequest permission is missing from the manifest');

        const handler = details => {
            const created = this.createdSeen.has(details.tabId);
            const previous = this.requestIds.get(details.tabId);
            const which = previous === undefined
                ? 'the first request of the tab'
                : previous === details.requestId ? 'the same requestId as the previous hop, a redirect' : 'a new requestId';

            this.requestIds.set(details.tabId, details.requestId);

            if (previous === undefined) {
                this.firstRequest.set(details.tabId, {created, hops: 1, oneRequestId: true, cookieStoreId: details.cookieStoreId});
            } else {
                const first = this.firstRequest.get(details.tabId);

                first.hops++;
                first.oneRequestId &&= previous === details.requestId;
            }

            this.mark(details.tabId, 'webRequest.onBeforeRequest');
            this.record('webRequest.onBeforeRequest', () => `${this.known(details.tabId)}  ${short(details.url)}  ${which}, tabs.onCreated delivered before this: ${created}`);

            const release = this.probe(details.tabId)
                .then(() => hold && wait(hold))
                .then(() => {
                    this.record('webRequest.onBeforeRequest', () => `${this.known(details.tabId)}  released${hold ? ` after holding the request ${hold} ms more` : ''}`);
                    return {};
                });

            this.held.push(release);

            return release;
        };

        try {
            browser.webRequest.onBeforeRequest.addListener(handler, {urls: ['<all_urls>'], types: ['main_frame']}, ['blocking']);
        } catch (error) {
            this.require('blocking webRequest listener registered', false, `${error.message}, is the webRequestBlocking permission missing from the manifest?`);
        }

        this.listeners.push({target: browser.webRequest.onBeforeRequest, handler});
    }

    async probe(tabId) {
        const tab = await browser.tabs.get(tabId).catch(error => ({error: error.message}));
        const got = tab.error
            ? `rejected, ${tab.error}`
            : `url:${short(tab.url)} status:${tab.status} index:${tab.index} in the scene window:${tab.windowId === this.win}`;

        this.record('probe tabs.get', () => `${this.known(tabId)}  ${got}`);

        const started = this.ms();
        const set = await browser.sessions.setTabValue(tabId, PROBE_KEY, PROBE_VALUE).then(
            () => 'ok',
            error => `rejected, ${error.message}`,
        );
        const took = this.ms() - started;

        this.record('probe setTabValue', () => `${this.known(tabId)}  ${set}, took ${took} ms`);

        const first = this.firstRequest.get(tabId);

        if (first && first.probed === undefined) {
            first.probed = {get: !tab.error, set: set === 'ok'};
        }
    }

    async released() {
        await Promise.allSettled(this.held);
        await this.settled();
    }

    async readBack(name) {
        const value = await browser.sessions.getTabValue(this.id(name), PROBE_KEY).catch(error => `rejected, ${error.message}`);

        this.expect(`${name}: sessions.getTabValue after the load returns the value set from inside onBeforeRequest (BEHAVIOR-CREATE-TABS.md §24)`, value === PROBE_VALUE ? 'the value' : JSON.stringify(value), 'the value');
    }

    async idsNow() {
        return new Set((await this.query()).map(tab => tab.id));
    }

    async adopt(name, idsBefore) {
        const windowsBefore = (await browser.windows.getAll({windowTypes: ['normal']})).length;

        await this.settled({until: state => state.tabs.some(tab => !idsBefore.has(tab.id))});

        const fresh = (await this.query()).find(tab => !idsBefore.has(tab.id));

        if (!fresh) {
            const windowsNow = (await browser.windows.getAll({windowTypes: ['normal']})).length;

            this.note(`${name}: no new tab appeared in the scene window, normal windows before: ${windowsBefore}, now: ${windowsNow}`);
            return null;
        }

        this.bind(fresh.id, name);
        this.createdByAction.add(fresh.id);

        return fresh;
    }

    // the container of a new tab at the three moments the add-on reads it, next to the container of the tab it came from
    async tellContainer(name, fromName, containerId) {
        const label = cookieStoreId => cookieStoreId === containerId ? 'the container' : cookieStoreId ?? 'not told';
        const tabId = this.id(name);
        const loaded = await browser.tabs.get(tabId);
        const from = await browser.tabs.get(this.id(fromName));
        const first = this.firstRequest.get(tabId);

        let requested = 'no request';

        if (first) {
            requested = label(first.cookieStoreId);
        }

        const told = {
            from: label(from.cookieStoreId),
            created: label(this.bornIn.get(tabId)),
            requested,
            loaded: label(loaded.cookieStoreId),
        };

        this.note(`${name}, made from ${fromName} of ${told.from}: at tabs.onCreated ${told.created}, in the first request ${told.requested}, after the load ${told.loaded}`);

        return told;
    }

    // the opener of a new tab the add-on did not make: in the tab tabs.onCreated carries, and by tabs.get now
    async tellOpener(name) {
        const opener = openerTabId => {
            if (openerTabId === undefined) {
                return 'none';
            }

            return this.known(openerTabId);
        };
        const tabId = this.id(name);
        const {openerTabId} = await browser.tabs.get(tabId);
        const told = {created: opener(this.bornWithOpener.get(tabId)), now: opener(openerTabId)};

        this.note(`${name}: opener at tabs.onCreated ${told.created}, now ${told.now}`);

        return told;
    }

    // `expected` is the name of the tab it is linked to, or `none` (BEHAVIOR-OPENER.md §22)
    async expectOpener(name, expected) {
        const told = await this.tellOpener(name);

        this.expect(`the opener of ${name} at tabs.onCreated and after the load is ${expected} (BEHAVIOR-OPENER.md §22)`, told, {created: expected, now: expected});
    }

    // a tab a page opened is in the container of the page at every moment (BEHAVIOR-CREATE-TABS.md §76)
    async expectContainerOfPage(name, fromName, containerId) {
        const {from, created, requested, loaded} = await this.tellContainer(name, fromName, containerId);

        this.expect(`${name} is in the container of ${fromName} at tabs.onCreated, in its first request and after the load (BEHAVIOR-CREATE-TABS.md §76)`, {created, requested, loaded}, {created: from, requested: from, loaded: from});
    }

    summarize(name) {
        const marks = this.marks.get(this.id(name));

        if (!marks) {
            this.note(`${name}: no event recorded for it`);
            return;
        }

        const order = [...marks].sort((a, b) => a[1] - b[1]).map(([event, at]) => `${event} at ${at} ms`).join(' → ');

        this.note(`${name}: ${order}`);

        const created = marks.get('tabs.onCreated');
        const request = marks.get('webRequest.onBeforeRequest');

        if (created === undefined || request === undefined) {
            this.note(`${name}: ${created === undefined ? 'tabs.onCreated' : 'webRequest.onBeforeRequest'} was never delivered`);
        } else {
            this.note(`${name}: ${created <= request ? 'tabs.onCreated came first' : 'webRequest.onBeforeRequest came first'}, ${Math.abs(request - created)} ms apart`);
        }

        const first = this.firstRequest.get(this.id(name));

        this.expect(`${name}: tabs.onCreated is delivered before the first onBeforeRequest of the tab (BEHAVIOR-CREATE-TABS.md §23)`, first?.created, true);
        this.expect(`${name}: inside that listener tabs.get resolves and sessions.setTabValue succeeds (§24)`, first?.probed, {get: true, set: true});

        if (first?.hops > 1) {
            this.expect(`${name}: all ${first.hops} hops of the first load share one requestId (§25)`, first.oneRequestId, true);
        }
    }
}

export const testClass = FirstLoadTest;

async function createWithUrl(t, name) {
    await t.step(`tabs.create({url: http?tab=${name}, active: false})`, async () => {
        const tab = await browser.tabs.create({windowId: t.win, url: sceneUrl(name, NETWORK_URL), active: false});

        t.mark(tab.id, 'tabs.create resolved');
        t.record('tabs.create', () => `${t.known(tab.id)}  resolved`);
        t.bind(tab.id, name);
        t.createdByAction.add(tab.id);
        t.expected.set(tab.id, name);
    }, {snap: false});

    await t.released();
    await t.snap('after');
    await t.readBack(name);
    t.summarize(name);
}

async function openLinkPage(t, to, {name = 'page', ...properties} = {}) {
    const tab = await browser.tabs.create({windowId: t.win, url: `${LINK_URL}?tab=${name}&to=${encodeURIComponent(to)}`, active: true, ...properties});

    t.bind(tab.id, name);
    t.expected.set(tab.id, name);

    await t.settled();
    await wait(LOAD_WAIT);

    return tab;
}

async function requireInContainer(t, name, cookieStoreId) {
    const tab = await browser.tabs.get(t.id(name));

    t.require(`${name} lives in the container`, tab.cookieStoreId === cookieStoreId, `it reports ${tab.cookieStoreId}`);
}

// a scene tab named boxed, in the container of the test
async function createBoxed(t, cookieStoreId) {
    const tab = await browser.tabs.create({windowId: t.win, url: t.tabUrl('boxed'), active: false, cookieStoreId});

    t.bind(tab.id, 'boxed');
    t.expected.set(tab.id, 'boxed');

    await t.settled();
    await requireInContainer(t, 'boxed', cookieStoreId);
}

async function finishOpened(t, idsBefore, {named = true} = {}) {
    const opened = await t.adopt('opened', idsBefore);

    if (opened && named) {
        t.expected.set(opened.id, 'opened');
    }

    await t.released();
    await t.snap('after');

    if (opened) {
        await t.readBack('opened');
        t.summarize('opened');
    }
}

export const tests = [

{
    id: 'R21.01',
    title: 'tabs.create with an http url: tabs.onCreated against webRequest.onBeforeRequest of the first load, and the tab as the request listener sees it',
    async run(t) {
        await t.scene(['x']);

        t.listenRequests();
        t.watch(WATCH, {updatedKeys: UPDATED_KEYS});
        await t.snap('before');

        await createWithUrl(t, 'new');
    },
},

{
    id: 'R21.02',
    title: `tabs.create with an http url while the blocking listener HOLDS the request ${HOLD_WAIT} ms after the probe: do tabs.onCreated and the resolve of tabs.create arrive during the hold`,
    async run(t) {
        await t.scene(['x']);

        t.listenRequests({hold: HOLD_WAIT});
        t.watch(WATCH, {updatedKeys: UPDATED_KEYS});
        await t.snap('before');

        await createWithUrl(t, 'new');
    },
},

{
    id: 'R21.03',
    title: 'window.open from a page of the add-on: the same timeline for a tab the page opened',
    async run(t) {
        await t.scene(['x']);

        const to = sceneUrl('opened', NETWORK_URL);
        const page = await openLinkPage(t, to);

        t.listenRequests();
        t.watch(WATCH, {updatedKeys: UPDATED_KEYS});
        await t.snap('before');

        const idsBefore = await t.idsNow();

        await t.step('tabs.sendMessage(page, {action: open})  // the page calls window.open(http?tab=opened, _blank)', async () => {
            const reply = await browser.tabs.sendMessage(page.id, {action: 'open', to}).catch(error => ({error: error.message}));

            t.record('window.open', () => reply.error ? `sendMessage rejected, ${reply.error}` : `returned ${reply.opened ? 'a window' : 'null (blocked)'}`);
        }, {wait: 0, snap: false});

        await finishOpened(t, idsBefore);
    },
},

{
    id: 'R21.04',
    title: 'MANUAL: a middle-click on a link in a page of the add-on, the timeline for a tab the USER opened',
    async run(t) {
        await t.scene(['x']);

        await openLinkPage(t, sceneUrl('opened', NETWORK_URL));

        t.listenRequests();
        t.watch(WATCH, {updatedKeys: UPDATED_KEYS});
        await t.snap('before');

        const idsBefore = await t.idsNow();

        t.act('USER: middle-click the link on the active page');
        await t.ask('The active tab of the scene window shows one link. MIDDLE-CLICK it (or Ctrl+click) so it opens in a new tab, wait for that page to load, then T.visualAnswer("done")');

        await finishOpened(t, idsBefore);
    },
},

{
    id: 'R21.05',
    url: NETWORK_URL,
    title: 'MANUAL: a middle-click on the only link of a WEB page, the timeline for a tab the user opened from web content',
    async run(t) {
        await t.scene(['x']);

        t.listenRequests();
        t.watch(WATCH, {updatedKeys: UPDATED_KEYS});
        await t.snap('before');

        const idsBefore = await t.idsNow();

        t.act('USER: middle-click the only link of the web page');
        await t.ask('The active tab of the scene window is a web page with a single link. MIDDLE-CLICK it (or Ctrl+click) so it opens in a new tab, wait for that page to load, then T.visualAnswer("done")');

        await finishOpened(t, idsBefore, {named: false});
    },
},

{
    id: 'R21.06',
    title: 'window.open from a page of the add-on in no container and from one in a container: the container of the tab each page opens - at tabs.onCreated, in its first request and after the load',
    async run(t) {
        await t.scene(['x']);

        await withContainer(t, async cookieStoreId => {
            const cases = [
                {from: 'plainPage', opened: 'fromPlain', properties: {}},
                {from: 'boxedPage', opened: 'fromBoxed', properties: {cookieStoreId}},
            ];

            for (const {from, opened, properties} of cases) {
                await openLinkPage(t, sceneUrl(opened, NETWORK_URL), {name: from, ...properties});
            }

            await requireInContainer(t, 'boxedPage', cookieStoreId);

            t.listenRequests();
            t.watch(WATCH, {updatedKeys: UPDATED_KEYS});
            await t.snap('before');

            for (const {from, opened} of cases) {
                const to = sceneUrl(opened, NETWORK_URL);
                const idsBefore = await t.idsNow();

                await t.step(`tabs.sendMessage(${from}, {action: open})  // the page calls window.open(http?tab=${opened}, _blank)`, async () => {
                    const reply = await browser.tabs.sendMessage(t.id(from), {action: 'open', to}).catch(error => ({error: error.message}));

                    t.record('window.open', () => reply.error ? `sendMessage rejected, ${reply.error}` : `returned ${reply.opened ? 'a window' : 'null (blocked)'}`);
                }, {wait: 0, snap: false});

                const tab = await t.adopt(opened, idsBefore);

                if (tab) {
                    t.expected.set(tab.id, opened);
                }

                await t.released();
                await t.snap(`after ${opened}`);

                if (tab) {
                    await t.expectContainerOfPage(opened, from, cookieStoreId);
                    await t.expectOpener(opened, from);
                }
            }
        });
    },
},

{
    id: 'R21.07',
    url: NETWORK_URL,
    title: 'MANUAL: a middle-click on the only link of a WEB page in no container and of one in a container: the container of the tab the user opens from each',
    async run(t) {
        await t.scene(['plain']);

        await withContainer(t, async cookieStoreId => {
            await createBoxed(t, cookieStoreId);

            t.listenRequests();
            t.watch(WATCH, {updatedKeys: UPDATED_KEYS});
            await t.snap('before');

            for (const [from, opened] of [['plain', 'fromPlain'], ['boxed', 'fromBoxed']]) {
                await t.activate(from);

                const idsBefore = await t.idsNow();

                t.act(`USER: middle-click the only link of ${from}`);
                await t.ask(`The active tab of the scene window, ${from}, is a web page with a single link. MIDDLE-CLICK it (or Ctrl+click) so it opens in a new tab, wait for that page to load, then T.visualAnswer("done")`);

                const tab = await t.adopt(opened, idsBefore);

                await t.released();
                await t.snap(`after ${opened}`);

                if (tab) {
                    await t.expectContainerOfPage(opened, from, cookieStoreId);
                    await t.expectOpener(opened, from);
                }
            }
        });
    },
},

{
    id: 'R21.08',
    title: 'MANUAL: Ctrl+T while the active tab is in no container and while it is in a container: the container of the new tab',
    async run(t) {
        await t.scene(['plain']);

        await withContainer(t, async cookieStoreId => {
            await createBoxed(t, cookieStoreId);

            t.listenRequests();
            t.watch(WATCH, {updatedKeys: UPDATED_KEYS});
            await t.snap('before');

            // the name this browser gives its default container (BEHAVIOR-CREATE-TABS.md §73)
            const {cookieStoreId: noContainer} = await browser.tabs.get(t.id('plain'));

            for (const [from, opened] of [['plain', 'newByPlain'], ['boxed', 'newByBoxed']]) {
                await t.activate(from);

                const idsBefore = await t.idsNow();

                t.act(`USER: Ctrl+T while ${from} is the active tab`);
                await t.ask(`Click into the scene window, its active tab is ${from}. Press Ctrl+T once, leave the new tab as it is, then T.visualAnswer("done")`);

                const tab = await t.adopt(opened, idsBefore);

                await t.released();
                await t.snap(`after ${opened}`);

                if (tab) {
                    const {created, requested, loaded} = await t.tellContainer(opened, from, cookieStoreId);

                    t.expect(`${opened} is in no container, whatever ${from} is in, and makes no request (BEHAVIOR-CREATE-TABS.md §76)`, {created, requested, loaded}, {created: noContainer, requested: 'no request', loaded: noContainer});
                    await t.expectOpener(opened, 'none');
                }
            }
        });
    },
},

{
    id: 'R21.09',
    title: 'MANUAL: Ctrl+T, the URL of the new tab against the page the browser names as its new tab page - at tabs.onCreated, in its tabs.onUpdated and once the tab has come to rest; meant for a profile where ANOTHER ADD-ON replaces the new tab page, and for a clean one',
    async run(t) {
        await t.scene(['plain']);

        t.require('browserSettings.newTabPageOverride is present', Boolean(browser.browserSettings?.newTabPageOverride), 'the browserSettings permission is missing from the manifest');

        t.mask = maskUuids;

        const others = (await extensions()).filter(extension => extension.enabled && extension.id !== browser.runtime.id);
        const {value: newTabPage} = await browser.browserSettings.newTabPageOverride.get({});

        t.note(`other add-ons enabled in the profile: ${others.length}`);
        t.note(`browserSettings.newTabPageOverride names ${maskUuids(newTabPage)}`);

        t.listenRequests();
        t.watch(WATCH, {updatedKeys: UPDATED_KEYS});
        await t.snap('before');

        const idsBefore = await t.idsNow();

        t.act('USER: Ctrl+T while plain is the active tab');
        await t.ask('Click into the scene window, its active tab is plain. Press Ctrl+T once and leave the new tab as it is; should the browser show a notice about the new tab page of an add-on, keep that page. Wait until the new tab shows its page, then T.visualAnswer("done")');

        const tab = await t.adopt('newTab', idsBefore);

        await t.released();
        await t.snap('after');

        if (tab) {
            const born = t.bornOn.get(tab.id);
            const rest = await browser.tabs.get(tab.id);

            t.require('tabs.onCreated of newTab was delivered', Boolean(born), 'the event never came for the tab the scene window got');

            t.note(`newTab: at tabs.onCreated url:${maskUuids(born.url)} status:${born.status}, at rest url:${maskUuids(rest.url)} status:${rest.status}`);
            t.note(`newTab at rest tells the page browserSettings.newTabPageOverride names: ${rest.url === newTabPage}`);

            const {from: noContainer, created, requested, loaded} = await t.tellContainer('newTab', 'plain', null);
            const opener = await t.tellOpener('newTab');

            // recorded for a new tab page of another add-on, and for a browser set to open new tabs as a blank page;
            // with the settings of the browser as they are the second expectation is not measured yet
            if (newTabPage === NEW_TAB_PAGE) {
                t.expect(
                    'newTab comes to rest on about:newtab, the page browserSettings.newTabPageOverride names, makes no request, is in no container and has no opener (BEHAVIOR-CREATE-TABS.md §78)',
                    {atRest: rest.url, requested, container: {created, loaded}, opener},
                    {
                        atRest: NEW_TAB_PAGE,
                        requested: 'no request',
                        container: {created: noContainer, loaded: noContainer},
                        opener: {created: 'none', now: 'none'},
                    },
                );
            }

            if (newTabPage.startsWith(EXTENSION_PROTOCOL) && !newTabPage.startsWith(OWN_ORIGIN)) {
                t.expect(
                    'newTab is born on about:blank with the status complete, comes to rest on the new tab page of the add-on, makes no request, is in no container and has no opener (BEHAVIOR-CREATE-TABS.md §77)',
                    {born, onNewTabPage: rest.url === newTabPage, requested, container: {created, loaded}, opener},
                    {
                        born: {url: 'about:blank', status: 'complete'},
                        onNewTabPage: true,
                        requested: 'no request',
                        container: {created: noContainer, loaded: noContainer},
                        opener: {created: 'none', now: 'none'},
                    },
                );
            }
        }
    },
},

];
