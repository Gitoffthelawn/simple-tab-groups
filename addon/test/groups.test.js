// groups.js: what an archiving of a group on the device keeps of its tabs (docs/DESIGN-CLOUD-UPLOAD.md §5), and which
// tabs a new group of a window takes (docs/DESIGN-GROUPS.md §2).

import {describe, test} from 'node:test';
import assert from 'node:assert/strict';

import {launch} from '../../browser-stub/browser-stub.js?addonRoot=../addon/src/';
import {loadFreshData} from './fresh-data-prop.js';

const ICON = 'data:image/png;base64,AAAA';
const THUMBNAIL = 'data:image/png;base64,BBBB';

describe('groups.js: an archiving of a group on the device', () => {
    test('a tab has an icon and a thumbnail in its session the cache has not read: after `archiveToggle` the storage holds the tab with both', async t => {
        const profile = launch(t, {storage: {local: {...await loadFreshData(t), showTabsWithThumbnailsInManageGroups: true}}});
        const background = profile.addon.background();

        await background.import('/background.js');
        await profile.settled();

        const Groups = await background.import('/js/groups.js');
        const Cache = await background.import('/js/cache.js');
        const tab = await background.browser.tabs.create({url: 'https://example.com/a', active: false, discarded: true});

        await profile.settled();

        const {id: groupId} = await Groups.add(undefined, [tab.id], 'To the archive');

        await Cache.setTabFavIcon(tab.id, ICON);
        await Cache.setTabThumbnail(tab.id, THUMBNAIL);

        // as a tab of a window opened anew: the values are in the session, the cache has not read them
        Cache.forgetTab(tab.id);

        await Groups.archiveToggle(groupId);
        await profile.settled();

        const [group] = profile.snapshot().storage.local.groups;

        assert.deepEqual([group.isArchive, group.tabs[0].favIconUrl, group.tabs[0].thumbnail], [true, ICON, THUMBNAIL]);
    });
});

describe('groups.js: a new group takes the tabs of its window', () => {
    // the add-on at work on a storage that holds `stored` over the data of a new install, and a window the user opens
    // then, with the one tab a window opens with
    async function startWithNewWindow(t, stored = {}) {
        const profile = launch(t, {storage: {local: {...await loadFreshData(t), ...stored}}});
        const background = profile.addon.background();

        await background.import('/background.js');
        await profile.settled();

        const {id: windowId} = await background.browser.windows.create();

        await profile.settled();

        const [tab] = await background.browser.tabs.query({windowId});

        return {profile, background, windowId, tab};
    }

    async function tabIdsOf(background, groupId) {
        const Groups = await background.import('/js/groups.js');
        const {group} = await Groups.load(groupId, true);

        return group.tabs.map(({id}) => id);
    }

    test('a window has one tab: after `add` for the window the tab is a tab of the new group', async t => {
        const {profile, background, windowId, tab} = await startWithNewWindow(t);
        const Groups = await background.import('/js/groups.js');

        const group = await Groups.add(windowId);

        await profile.settled();

        assert.deepEqual([group.tabs.map(({id}) => id), await tabIdsOf(background, group.id)], [[tab.id], [tab.id]]);
        assert.deepEqual(background.uncaught, []);
    });

    test('the add-on creates a group for every new window, and a window opens: its tab is a tab of the group of the window', async t => {
        const {background, windowId, tab} = await startWithNewWindow(t, {createNewGroupWhenOpenNewWindow: true});
        const Cache = await background.import('/js/cache.js');

        assert.deepEqual(await tabIdsOf(background, Cache.getWindowGroup(windowId)), [tab.id]);
        assert.deepEqual(background.uncaught, []);
    });
});
