// tabs.js: which tabs a move of the add-on answers with (docs/DESIGN-GROUPS.md §2).

import {describe, test} from 'node:test';
import assert from 'node:assert/strict';

import {launch} from '../../browser-stub/browser-stub.js?addonRoot=../addon/src/';
import {loadFreshData} from './fresh-data-prop.js';

describe('tabs.js: the answer of a move', () => {
    // the add-on at work in a profile of one window, `first` is the tab of that window
    async function startAddon(t) {
        const profile = launch(t, {storage: {local: await loadFreshData(t)}});
        const background = profile.addon.background();

        await background.import('/background.js');
        await profile.settled();

        const [first] = await background.browser.tabs.query({});
        const Tabs = await background.import('/js/tabs.js');

        return {profile, background, Tabs, first};
    }

    test('the only tab of a window goes first in a list, a tab of another window after it, both into that window: `moveNative` answers both, in the order of the list', async t => {
        const {profile, background, Tabs, first} = await startAddon(t);
        const {tabs, windows} = background.browser;
        const other = await tabs.create({windowId: first.windowId, url: 'https://example.com/other', active: false});
        const {id: windowId} = await windows.create();

        await profile.settled();

        const [only] = await tabs.query({windowId});
        const moved = await Tabs.moveNative([only, other], {windowId, index: 0});

        assert.deepEqual(moved.map(tab => [tab.id, tab.windowId, tab.index]), [[only.id, windowId, 0], [other.id, windowId, 1]]);
        assert.deepEqual(background.uncaught, []);
    });

    test('a tab is sent across the edge of the pinned tabs: `moveNative` answers no tab, and the tab stays where it was', async t => {
        const {profile, background, Tabs, first} = await startAddon(t);
        const {tabs} = background.browser;
        const {windowId} = first;

        await tabs.create({windowId, url: 'https://example.com/pinned', pinned: true, active: false});

        const mover = await tabs.create({windowId, url: 'https://example.com/mover', active: false});

        await profile.settled();

        const moved = await Tabs.moveNative([mover], {index: 0});
        const {index} = await tabs.get(mover.id);

        assert.deepEqual([moved, index], [[], mover.index]);
        assert.deepEqual(background.uncaught, []);
    });
});
