// The spec `containers`: the events of the containers, what the clearing of the add-on does with the temporary
// containers, which container of the browser a description of a backup names (docs/DESIGN-GROUPS.md §10), what
// becomes of a group and of a tab when the container they name is gone, the wait for the containers the browser
// refuses to tell (docs/DESIGN-GROUPS.md §8), and the container of a tab in a group (docs/DESIGN-GROUPS.md §9): in
// which one an open tab stays, which tab the browser opened is a new one, which gets the container of its group, for
// the tabs of which addresses a group decides, and what a tab created in a group gets. A test is named by
// its scenario; a scenario with a table has a test per row of the table; a test that stands on no scenario says what
// happens, in lower case. What goes to a backup and to the cloud is in `addon-data.test.js`.

import {describe, test} from 'node:test';
import assert from 'node:assert/strict';

import {launch} from '../../browser-stub/browser-stub.js?addonRoot=../addon/src/';
import {loadFreshData} from './fresh-data-prop.js';

const WORK = {name: 'Work', icon: 'briefcase', color: 'orange'};
const GONE_ID = 'firefox-container-99';

// the add-on at work in a profile with the container Work, on a storage that holds `stored` over the data of a new install
async function startAddon(t, stored = {}) {
    const profile = launch(t, {containers: [WORK], storage: {local: {...await loadFreshData(t), ...stored}}});
    const background = profile.addon.background();

    await background.import('/background.js');
    await profile.settled();

    const [{cookieStoreId: workId}] = await background.browser.contextualIdentities.query({});

    return {profile, background, workId};
}

describe('The add-on tells of the containers by events', () => {
    const EVENTS = ['added', 'updated', 'removed', 'updated.temporary', 'changed', 'changed:keys'];
    const namesOf = containers => Object.values(containers).map(container => container.name);

    // the add-on at work with a page that was open before its start; `events` gets every event of the containers each of
    // the two contexts hears: its name, what it carries, and the names of the containers the context holds by then
    async function startAddonWithPage(t) {
        const profile = launch(t, {containers: [WORK], storage: {local: await loadFreshData(t)}});
        const page = profile.addon.open('/options/options.html');
        const background = profile.addon.background();

        await background.import('/background.js');
        await profile.settled();

        const Containers = await background.import('/js/containers.js');
        const PageContainers = await page.import('/js/containers.js');
        const events = {background: [], page: []};

        for (const [context, ContextContainers] of [['background', Containers], ['page', PageContainers]]) {
            ContextContainers.on(EVENTS, ({action, container, cookieStoreId, changeInfo, temporary, containers, keys}) => {
                const carried = container?.name ?? changeInfo ?? cookieStoreId ?? temporary?.name ?? keys ?? namesOf(containers);

                events[context].push([action, carried, namesOf(ContextContainers.query())]);
            });
        }

        const [workId] = Object.keys(Containers.query());

        return {profile, background, Containers, PageContainers, events, workId};
    }

    test('A container is created, renamed and removed', async t => {
        const {profile, background, events, workId} = await startAddonWithPage(t);

        const {cookieStoreId: shopId} = await background.browser.contextualIdentities.create({name: 'Shop', icon: 'cart', color: 'blue'});
        await profile.settled();

        await background.browser.contextualIdentities.update(shopId, {name: 'Store'});
        await profile.settled();

        await background.browser.contextualIdentities.remove(shopId);
        await profile.settled();

        const expectedEvents = [
            ['added', 'Shop', ['Work', 'Shop']],
            ['changed', ['Work', 'Shop'], ['Work', 'Shop']],
            ['changed:keys', [workId, shopId], ['Work', 'Shop']],
            ['updated', {name: 'Store'}, ['Work', 'Store']],
            ['changed', ['Work', 'Store'], ['Work', 'Store']],
            ['changed:keys', [workId, shopId], ['Work', 'Store']],
            ['removed', shopId, ['Work']],
            ['changed', ['Work'], ['Work']],
            ['changed:keys', [workId], ['Work']],
        ];

        assert.deepEqual(events.background, expectedEvents);
        assert.deepEqual(events.page, expectedEvents);
        assert.deepEqual(background.uncaught, []);
    });

    test('A temporary container comes and goes', async t => {
        const {profile, background, Containers, PageContainers, events} = await startAddonWithPage(t);

        const {cookieStoreId} = await Containers.createTemporary();
        await profile.settled();

        const isTemporaryOnPage = PageContainers.isTemporary(cookieStoreId);

        await background.browser.contextualIdentities.remove(cookieStoreId);
        await profile.settled();

        assert.equal(isTemporaryOnPage, true);
        assert.equal(PageContainers.get(cookieStoreId), null);
        assert.deepEqual(events, {background: [], page: []});
        assert.deepEqual(background.uncaught, []);
    });

    test('a temporary container gets another color: no event of one container comes, the background and a page get changed and changed:keys', async t => {
        const {profile, background, Containers, events, workId} = await startAddonWithPage(t);

        const {cookieStoreId} = await Containers.createTemporary();
        await profile.settled();

        await background.browser.contextualIdentities.update(cookieStoreId, {color: 'red'});
        await profile.settled();

        const expectedEvents = [
            ['changed', ['Work'], ['Work']],
            ['changed:keys', [workId], ['Work']],
        ];

        assert.deepEqual(events.background, expectedEvents);
        assert.deepEqual(events.page, expectedEvents);
    });

    test('A container is renamed into a temporary one and back', async t => {
        const {profile, background, Containers, events, workId} = await startAddonWithPage(t);
        const [numberOfContainer] = /\d+$/.exec(workId);

        await background.browser.contextualIdentities.update(workId, {name: `${Containers.TEMPORARY.name} ${numberOfContainer}`});
        await profile.settled();

        await background.browser.contextualIdentities.update(workId, {name: 'Work'});
        await profile.settled();

        const expectedEvents = [
            ['removed', workId, []],
            ['changed', [], []],
            ['changed:keys', [], []],
            ['added', 'Work', ['Work']],
            ['changed', ['Work'], ['Work']],
            ['changed:keys', [workId], ['Work']],
        ];

        assert.deepEqual(events.background, expectedEvents);
        assert.deepEqual(events.page, expectedEvents);
    });

    test('The title of the temporary container is changed', async t => {
        const {profile, background, PageContainers, events, workId} = await startAddonWithPage(t);
        const Constants = await background.import('/js/constants.js');
        const Settings = await background.import('/js/settings.js');

        await Settings.save({temporaryContainerTitle: 'Tmp'});
        await profile.settled();

        const expectedEvents = [
            ['updated.temporary', 'Tmp', ['Work']],
            ['changed', ['Work'], ['Work']],
            ['changed:keys', [workId], ['Work']],
        ];

        assert.deepEqual(events.background, expectedEvents);
        assert.deepEqual(events.page, expectedEvents);
        assert.equal(PageContainers.query({temporaryContainer: true})[Constants.TEMPORARY_CONTAINER].name, 'Tmp');
        assert.deepEqual(background.uncaught, []);
    });
});

describe('The temporary container has a color the browser has', () => {
    test('The color of a temporary container', async t => {
        const {background} = await startAddon(t);
        const Containers = await background.import('/js/containers.js');

        const {color} = await Containers.createTemporary();

        assert.equal(Containers.TEMPORARY.color, color);
    });
});

describe('The clearing of the add-on keeps the temporary containers temporary', () => {
    const FORMER_TITLE = 'Tmp';
    const BACKUP_TITLE = 'Bkp';

    // the add-on at work with the options page open
    async function openAddon(profile) {
        const page = profile.addon.open('/options/options.html');
        const background = profile.addon.background();

        await background.import('/background.js');
        await profile.settled();

        return {page, Containers: await background.import('/js/containers.js'), tabs: background.browser.tabs};
    }

    for (const [row, clear, getTitle] of [
        ['the clearing of the add-on on the options page', send => send('BG.clearAddon'), freshData => freshData.temporaryContainerTitle],
        ['a restore with the clearing of a backup that has no title', send => send('BG.restoreBackup', {groups: []}, true), freshData => freshData.temporaryContainerTitle],
        ['a restore with the clearing of a backup with the title `Bkp`', send => send('BG.restoreBackup', {groups: [], temporaryContainerTitle: BACKUP_TITLE}, true), () => BACKUP_TITLE],
    ]) {
        test(`The add-on is cleared: ${row}`, async t => {
            const freshData = await loadFreshData(t);
            const profile = launch(t, {storage: {local: {...freshData, temporaryContainerTitle: FORMER_TITLE}}});
            const {page, Containers, tabs} = await openAddon(profile);
            const {cookieStoreId} = await Containers.createTemporary();
            const [number] = /\d+$/.exec(cookieStoreId);

            // a tab keeps the temporary container through the start
            await tabs.create({url: 'https://example.com/in-temporary', cookieStoreId, active: false});
            await profile.settled();

            const {sendMessageModule} = (await page.import('/js/messages.js')).connectToBackground('containers.test', []);

            clear(sendMessageModule); // no answer comes: the add-on reloads
            await profile.settled();

            const {Containers: ContainersAfter} = await openAddon(profile);
            const [container, ...otherContainers] = profile.snapshot().containers;

            assert.deepEqual([container.name, otherContainers], [`${getTitle(freshData)} ${number}`, []]);
            assert.equal(ContainersAfter.isTemporary(container.cookieStoreId), true);
        });
    }
});

describe('Foreign data names a container of the browser by its description', () => {
    const lookOf = ({name, color, icon}) => [name, color, icon];

    // a profile with the containers `ownContainers` restores a backup that describes the containers `described`, each by
    // the color and the icon it is given; a group for each opens its new tabs in it. FIRST is the first color or icon of
    // the browser, SECOND its second one. It gives the looks of the containers of the profile, and of the one each
    // group names
    const FIRST = Symbol('the first of the browser');
    const SECOND = Symbol('the second of the browser');

    async function restoreGroupsOf(t, described, ownContainers = []) {
        const profile = launch(t, {storage: {local: await loadFreshData(t)}});
        const page = profile.addon.open('/options/options.html');
        const background = profile.addon.background();

        await background.import('/background.js');
        await profile.settled();

        const {contextualIdentities} = background.browser;
        const Groups = await background.import('/js/groups.js');
        const {sendMessageModule} = (await page.import('/js/messages.js')).connectToBackground('containers.test', []);
        const [[firstColor, secondColor], [firstIcon, secondIcon]] = await Promise.all([contextualIdentities.getSupportedColors(), contextualIdentities.getSupportedIcons()]);
        const colorOf = color => ({[FIRST]: firstColor.color, [SECOND]: secondColor.color})[color] ?? color;
        const iconOf = icon => ({[FIRST]: firstIcon.icon, [SECOND]: secondIcon.icon})[icon] ?? icon;
        const toLook = ({name = 'Work', color, icon}) => [name, colorOf(color), iconOf(icon)];

        for (const container of ownContainers) {
            const [name, color, icon] = toLook(container);

            await contextualIdentities.create({name, color, icon});
        }

        await profile.settled();

        const describedIds = described.map((container, index) => `firefox-container-${90 + index}`);

        // no answer comes: the add-on reloads
        sendMessageModule('BG.restoreBackup', {
            groups: describedIds.map((cookieStoreId, index) => ({...Groups.create(`group-${index}`, 'Group'), newTabContainer: cookieStoreId})),
            containers: Object.fromEntries(describedIds.map((cookieStoreId, index) => {
                const {name = 'Work', color, icon} = described[index];

                return [cookieStoreId, {name, ...color && {color: colorOf(color)}, ...icon && {icon: iconOf(icon)}, cookieStoreId}];
            })),
        }, false);
        await profile.settled();

        const {containers, storage} = profile.snapshot();

        return {
            toLook,
            looksOfProfile: containers.map(lookOf),
            looksOfGroups: describedIds.map((cookieStoreId, index) => {
                const group = storage.local.groups.find(group => group.id === `group-${index}`);

                return lookOf(containers.find(container => container.cookieStoreId === group.newTabContainer));
            }),
        };
    }

    // the icon the backup describes `Work`, orange, by; the containers of the profile; the container the group names;
    // whether it is a new one
    for (const [title, icon, ownContainers, named, isCreated] of [
        ['the same container', 'briefcase', [{color: 'orange', icon: 'briefcase'}], {color: 'orange', icon: 'briefcase'}, false],
        ['another icon the browser has', 'briefcase', [{color: 'orange', icon: 'gift'}], {color: 'orange', icon: 'briefcase'}, true],
        ['an icon the browser has not, a container with another icon', 'robot', [{color: 'orange', icon: 'gift'}], {color: 'orange', icon: FIRST}, true],
        ['an icon the browser has not, a container with the first icon', 'robot', [{color: 'orange', icon: 'gift'}, {color: 'orange', icon: FIRST}], {color: 'orange', icon: FIRST}, false],
    ]) {
        test(`The container a description names: ${title}`, async t => {
            const {toLook, looksOfProfile, looksOfGroups} = await restoreGroupsOf(t, [{color: 'orange', icon}], ownContainers);

            assert.deepEqual(looksOfGroups, [toLook(named)]);
            assert.deepEqual(looksOfProfile, [...ownContainers.map(toLook), ...isCreated ? [toLook(named)] : []]);
        });
    }

    // the look the backup describes, and the one the container gets
    for (const [title, described, created] of [
        ['the color `orange`, the icon `briefcase`', {color: 'orange', icon: 'briefcase'}, {color: 'orange', icon: 'briefcase'}],
        ['the color `orange`, the icon `robot`, which the browser has not', {color: 'orange', icon: 'robot'}, {color: 'orange', icon: FIRST}],
        ['the color `magenta`, which the browser has not, the icon `briefcase`', {color: 'magenta', icon: 'briefcase'}, {color: FIRST, icon: 'briefcase'}],
        ['neither a color nor an icon', {}, {color: FIRST, icon: FIRST}],
    ]) {
        test(`The color and the icon of a created container: ${title}`, async t => {
            const {toLook, looksOfProfile} = await restoreGroupsOf(t, [described]);

            assert.deepEqual(looksOfProfile, [toLook(created)]);
        });
    }

    // the two descriptions in the order of the backup, and the icon the group of each names
    for (const [title, described, named] of [
        ['the one with the icon the browser has not goes first', ['robot', FIRST], [SECOND, FIRST]],
        ['the one with the icon the browser has not goes last', [FIRST, 'robot'], [FIRST, SECOND]],
    ]) {
        test(`Two descriptions the browser cannot tell apart: ${title}`, async t => {
            const {toLook, looksOfProfile, looksOfGroups} = await restoreGroupsOf(t, described.map(icon => ({color: 'orange', icon})));
            const looks = named.map(icon => toLook({color: 'orange', icon}));

            assert.deepEqual(looksOfGroups, looks);
            assert.deepEqual(looksOfProfile.toSorted(), looks.toSorted());
        });
    }

    test('two descriptions of one icon with colors the browser has not: they get the first and the second color of the browser, the icon stays', async t => {
        const {toLook, looksOfGroups} = await restoreGroupsOf(t, [{color: 'magenta', icon: 'briefcase'}, {color: 'neon', icon: 'briefcase'}]);

        assert.deepEqual(looksOfGroups, [toLook({color: FIRST, icon: 'briefcase'}), toLook({color: SECOND, icon: 'briefcase'})]);
    });

    test('Two descriptions that are the same', async t => {
        const {toLook, looksOfProfile, looksOfGroups} = await restoreGroupsOf(t, [{color: 'orange', icon: 'robot'}, {color: 'orange', icon: 'robot'}]);
        const look = toLook({color: 'orange', icon: FIRST});

        assert.deepEqual(looksOfGroups, [look, look]);
        assert.deepEqual(looksOfProfile, [look]);
    });

    test('A temporary container is not taken', async t => {
        const {temporaryContainerTitle} = await loadFreshData(t);
        const temporary = {name: `${temporaryContainerTitle} 6`, color: 'orange', icon: 'briefcase'};
        const {toLook, looksOfProfile, looksOfGroups} = await restoreGroupsOf(t, [temporary], [temporary]);

        assert.deepEqual(looksOfGroups, [toLook(temporary)]);
        assert.deepEqual(looksOfProfile, [toLook(temporary), toLook(temporary)]);
    });
});

describe('A read of a container that is gone gives what the cleaning will leave', () => {
    test('a container the browser has not is not a temporary one, and there is no container to get for it', async t => {
        const {background, workId} = await startAddon(t);
        const Constants = await background.import('/js/constants.js');
        const Containers = await background.import('/js/containers.js');
        const ids = [GONE_ID, Constants.TEMPORARY_CONTAINER, workId, Constants.DEFAULT_COOKIE_STORE_ID, undefined];

        assert.deepEqual(ids.map(id => Containers.isTemporary(id)), [false, true, false, false, false]);
        assert.deepEqual(ids.map(id => Containers.get(id)?.cookieStoreId), [
            undefined,
            Constants.TEMPORARY_CONTAINER,
            workId,
            Constants.DEFAULT_COOKIE_STORE_ID,
            Constants.DEFAULT_COOKIE_STORE_ID,
        ]);
        assert.equal(Containers.get(GONE_ID), null);
    });

    test('a fallback is given for a container the browser has not: the container of the fallback, and none when the browser has not that one either', async t => {
        const {background, workId} = await startAddon(t);
        const Constants = await background.import('/js/constants.js');
        const Containers = await background.import('/js/containers.js');
        const idOf = (...args) => Containers.get(...args)?.cookieStoreId;

        assert.deepEqual(
            [idOf(GONE_ID, workId), idOf(workId, Constants.TEMPORARY_CONTAINER), idOf(GONE_ID, Constants.DEFAULT_COOKIE_STORE_ID), idOf(GONE_ID, 'firefox-container-98')],
            [workId, workId, Constants.DEFAULT_COOKIE_STORE_ID, undefined],
        );
    });

    test('The title of the group', async t => {
        const {background, workId} = await startAddon(t);
        const Groups = await background.import('/js/groups.js');
        const titleWith = newTabContainer => Groups.getTitle({...Groups.create('the-group', 'Group'), newTabContainer}, 'withContainer');

        assert.deepEqual([titleWith(workId), titleWith(GONE_ID)], ['[Work] Group', 'Group']);
    });

    test('a group names a container that is gone, and the groups are not cleaned yet: a plugin is told of the group as of one without a container', async t => {
        const {background} = await startAddon(t);
        const Constants = await background.import('/js/constants.js');
        const Groups = await background.import('/js/groups.js');
        const {contextualIdentity} = Groups.mapForExternalExtension({...Groups.create('the-group', 'Group'), newTabContainer: GONE_ID});

        assert.equal(contextualIdentity?.cookieStoreId, Constants.NEW_GROUP.newTabContainer);
    });

    test('A new tab of the group', async t => {
        const {background, workId} = await startAddon(t);
        const {NEW_GROUP} = await background.import('/js/constants.js');
        const Tabs = await background.import('/js/tabs.js');
        const cookieStoreIdIn = newTabContainer => Tabs.getCookieStoreIdForNew({cookieStoreId: NEW_GROUP.newTabContainer}, {...NEW_GROUP, newTabContainer});

        assert.deepEqual([cookieStoreIdIn(workId), cookieStoreIdIn(GONE_ID)], [workId, NEW_GROUP.newTabContainer]);
    });

    test('a group excludes a container that is gone from the reopening, and the groups are not cleaned yet: its tab goes to the container of the group, a tab of an excluded container the browser has stays', async t => {
        const {background, workId} = await startAddon(t);
        const {NEW_GROUP} = await background.import('/js/constants.js');
        const Tabs = await background.import('/js/tabs.js');
        const cookieStoreIdOf = cookieStoreId => Tabs.getCookieStoreIdForNew({cookieStoreId}, {
            newTabContainer: workId,
            ifDifferentContainerReOpen: true,
            excludeContainersForReOpen: [GONE_ID, NEW_GROUP.newTabContainer],
        });

        assert.deepEqual([cookieStoreIdOf(GONE_ID), cookieStoreIdOf(NEW_GROUP.newTabContainer)], [workId, NEW_GROUP.newTabContainer]);
    });

    // the table of docs/DESIGN-GROUPS.md §9: the settings of the group decide, as for a tab of any other container
    for (const [groupSettings, groupHasContainer, ifDifferentContainerReOpen] of [
        ['has a container and reopens tabs in it', true, true],
        ['has no container and reopens tabs', false, true],
        ['has a container and keeps the containers of tabs', true, false],
        ['has no container and keeps the containers of tabs', false, false],
    ]) {
        test(`A tab is created under a container that is gone: ${groupSettings}`, async t => {
            const {background, workId} = await startAddon(t);
            const Containers = await background.import('/js/containers.js');
            const {NEW_GROUP} = await background.import('/js/constants.js');
            const Tabs = await background.import('/js/tabs.js');
            const newTabContainer = groupHasContainer ? workId : NEW_GROUP.newTabContainer;

            const tab = await Tabs.create({
                url: 'https://example.com/',
                cookieStoreId: GONE_ID,
                newTabContainer,
                ifDifferentContainerReOpen,
                excludeContainersForReOpen: NEW_GROUP.excludeContainersForReOpen,
            });

            assert.equal(ifDifferentContainerReOpen ? tab.cookieStoreId === newTabContainer : Containers.isTemporary(tab.cookieStoreId), true);
        });
    }
});

describe('A tab of a closed window waits for a window, and its container is gone', () => {
    const IN_CONTAINER_URL = 'https://example.com/in-container';
    const PLAIN_URL = 'https://example.com/plain';

    for (const groupReopens of [false, true]) {
        test(`its group ${groupReopens ? 'reopens tabs in its container' : 'keeps the containers of tabs'}: the tab comes back, in ${groupReopens ? 'the container of the group' : 'a temporary container'}`, async t => {
            const {create} = await launch(t).addon.background().import('/js/groups.js');
            const {profile, background, workId} = await startAddon(t, {
                groups: [{...create('the-group', 'Group'), ...groupReopens && {newTabContainer: 'firefox-container-6', ifDifferentContainerReOpen: true}}],
                tabsToRestore: [
                    {url: IN_CONTAINER_URL, title: 'In', groupId: 'the-group', cookieStoreId: GONE_ID},
                    {url: PLAIN_URL, title: 'Plain', groupId: 'the-group'},
                ],
            });
            const Containers = await background.import('/js/containers.js');
            const restoredTabs = profile.snapshot().windows.flatMap(win => win.tabs).filter(tab => tab.url?.startsWith('https://example.com/'));
            const {cookieStoreId} = restoredTabs.find(tab => tab.url === IN_CONTAINER_URL) ?? {};

            assert.equal(workId, 'firefox-container-6'); // the id the stored group names

            assert.deepEqual(restoredTabs.map(tab => tab.url).toSorted(), [IN_CONTAINER_URL, PLAIN_URL]);
            assert.equal(groupReopens ? cookieStoreId === workId : Containers.isTemporary(cookieStoreId), true);
            assert.equal(Object.hasOwn(profile.snapshot().storage.local, 'tabsToRestore'), false);
        });
    }
});

describe('The title of a group follows the name of its container', () => {
    test('A container is renamed', async t => {
        const {profile, background, workId} = await startAddon(t);
        const Groups = await background.import('/js/groups.js');
        const Menus = await background.import('/js/menus.js');
        const group = await Groups.add(undefined, [], 'Group');
        const menuItemId = Groups.getMenuId(group.id, Menus.ContextType.TAB);
        // what the add-on told the browser of the item last
        const titleInMenu = () => profile.calls('menus.update').findLast(call => call.args[0] === menuItemId).args[1].title;

        await Groups.update(group.id, {newTabContainer: workId});
        await profile.settled();

        await background.browser.contextualIdentities.update(workId, {name: 'Job'});
        await profile.settled();

        assert.equal(titleInMenu(), '[Job] Group');
        assert.deepEqual(background.uncaught, []);
    });

    test('The temporary container gets another title', async t => {
        const {profile, background} = await startAddon(t);
        const Constants = await background.import('/js/constants.js');
        const Groups = await background.import('/js/groups.js');
        const Settings = await background.import('/js/settings.js');
        const [{id: windowId}] = await background.browser.windows.getAll();
        const group = await Groups.add(windowId, [], 'Group');
        // what the add-on told the browser of the button of the window last
        const titleOfButton = () => profile.calls('browserAction.setTitle').findLast(call => call.args[0].windowId === windowId).args[0].title;

        await Groups.update(group.id, {newTabContainer: Constants.TEMPORARY_CONTAINER});
        await profile.settled();

        await Settings.save({temporaryContainerTitle: 'Tmp'});
        await profile.settled();

        assert.equal(titleOfButton().startsWith('[Tmp] Group'), true, titleOfButton());
        assert.deepEqual(background.uncaught, []);
    });
});

describe('A container that is gone leaves the groups', () => {
    test('The container of a group is removed', async t => {
        const {profile, background, workId} = await startAddon(t);
        const Groups = await background.import('/js/groups.js');
        const Menus = await background.import('/js/menus.js');
        const group = await Groups.add(undefined, [], 'Group');
        const menuItemId = Groups.getMenuId(group.id, Menus.ContextType.TAB);
        // what the add-on told the browser of the item last
        const titleInMenu = () => profile.calls('menus.update').findLast(call => call.args[0] === menuItemId).args[1].title;

        await Groups.update(group.id, {newTabContainer: workId});
        await profile.settled();

        assert.equal(titleInMenu(), '[Work] Group');

        await background.browser.contextualIdentities.remove(workId);
        await profile.settled();

        assert.equal(titleInMenu(), 'Group');
        assert.deepEqual(background.uncaught, []);
    });

    test('A container is removed while the add-on starts', async t => {
        const {create} = await launch(t).addon.background().import('/js/groups.js');
        const profile = launch(t, {
            containers: [WORK],
            storage: {local: {...await loadFreshData(t), groups: [{...create('the-group', 'Group'), newTabContainer: 'firefox-container-6'}]}},
        });
        const background = profile.addon.background();
        const cookieStoreIdOfGroup = () => profile.snapshot().storage.local.groups[0].newTabContainer;

        await background.import('/background.js');

        // the start builds the menus before it puts its listeners on
        for (let turn = 0; !profile.calls('menus.create').length; turn++) {
            assert.ok(turn < 10_000, 'the start has built no menus');
            await new Promise(resolve => setImmediate(resolve));
        }

        assert.equal(cookieStoreIdOfGroup(), 'firefox-container-6');

        await background.browser.contextualIdentities.remove('firefox-container-6');
        await profile.settled();

        const {NEW_GROUP} = await background.import('/js/constants.js');

        assert.equal(cookieStoreIdOfGroup(), NEW_GROUP.newTabContainer);
        assert.deepEqual(background.uncaught, []);
    });
});

describe('A container that becomes a temporary one leaves the groups', () => {
    // the container gets the name of a temporary one: the title of the setting and the number of the container
    async function renameIntoTemporary(profile, background, cookieStoreId) {
        const {TEMPORARY} = await background.import('/js/containers.js');
        const [number] = /\d+$/.exec(cookieStoreId);

        await background.browser.contextualIdentities.update(cookieStoreId, {name: `${TEMPORARY.name} ${number}`});
        await profile.settled();
    }

    test('The container of a group is renamed into a temporary one', async t => {
        const {profile, background, workId} = await startAddon(t);
        const {NEW_GROUP} = await background.import('/js/constants.js');
        const Groups = await background.import('/js/groups.js');
        const Menus = await background.import('/js/menus.js');
        const group = await Groups.add(undefined, [], 'Group');
        const menuItemId = Groups.getMenuId(group.id, Menus.ContextType.TAB);
        // what the add-on told the browser of the item last
        const titleInMenu = () => profile.calls('menus.update').findLast(call => call.args[0] === menuItemId).args[1].title;

        await Groups.update(group.id, {newTabContainer: workId, catchTabContainers: [workId]});
        await profile.settled();

        assert.equal(titleInMenu(), '[Work] Group');

        await renameIntoTemporary(profile, background, workId);

        const [{newTabContainer, catchTabContainers}] = profile.snapshot().storage.local.groups;

        assert.deepEqual([newTabContainer, catchTabContainers], [NEW_GROUP.newTabContainer, []]);
        assert.equal(titleInMenu(), 'Group');
        assert.deepEqual(background.uncaught, []);
    });

    test('A group that opens its new tabs in a temporary container', async t => {
        const {profile, background, workId} = await startAddon(t);
        const Groups = await background.import('/js/groups.js');
        const Constants = await background.import('/js/constants.js');
        const groupOfWork = await Groups.add(undefined, [], 'Of Work');
        const groupOfTemporary = await Groups.add(undefined, [], 'Of temporary');

        await Groups.update(groupOfWork.id, {newTabContainer: workId});
        await Groups.update(groupOfTemporary.id, {newTabContainer: Constants.TEMPORARY_CONTAINER});
        await renameIntoTemporary(profile, background, workId);

        const cookieStoreIdsOfGroups = profile.snapshot().storage.local.groups.map(group => group.newTabContainer);

        assert.deepEqual(cookieStoreIdsOfGroups, [Constants.NEW_GROUP.newTabContainer, Constants.TEMPORARY_CONTAINER]);
        assert.deepEqual(background.uncaught, []);
    });

    test('A saved tab of the container', async t => {
        const {create} = await launch(t).addon.background().import('/js/groups.js');
        const tabs = [{url: 'https://example.com/in-container', title: 'In', cookieStoreId: 'firefox-container-6'}];
        const {profile, background, workId} = await startAddon(t, {groups: [{...create('the-archive', 'Archive'), isArchive: true, tabs}]});
        const Constants = await background.import('/js/constants.js');

        await renameIntoTemporary(profile, background, workId);

        const cookieStoreIdsOfArchive = profile.snapshot().storage.local.groups[0].tabs.map(tab => tab.cookieStoreId);

        assert.deepEqual(cookieStoreIdsOfArchive, [Constants.TEMPORARY_CONTAINER]);
        assert.deepEqual(background.uncaught, []);
    });
});

describe('An open dialog of a group follows the containers', () => {
    test('A save names a container that is gone: a group', async t => {
        const {profile, background, workId} = await startAddon(t);
        const {NEW_GROUP} = await background.import('/js/constants.js');
        const Groups = await background.import('/js/groups.js');
        const {id} = await Groups.add(undefined, [], 'Group');

        await Groups.update(id, {newTabContainer: GONE_ID, catchTabContainers: [GONE_ID, workId]});
        await profile.settled();

        const [{newTabContainer, catchTabContainers}] = profile.snapshot().storage.local.groups;

        assert.deepEqual([newTabContainer, catchTabContainers], [NEW_GROUP.newTabContainer, [workId]]);
    });

    test('A save names a container that is gone: the default group', async t => {
        const {profile, background, workId} = await startAddon(t);
        const Groups = await background.import('/js/groups.js');

        await Groups.updateDefault({newTabContainer: GONE_ID, catchTabContainers: [GONE_ID, workId]});
        await profile.settled();

        assert.deepEqual(profile.snapshot().storage.local.defaultGroupProps, {catchTabContainers: [workId]});
    });
});

describe('A new look of a container reaches whoever shows it', () => {
    // a group that opens its new tabs in `cookieStoreId`, and what its handler of `updated` hears from then on
    async function addGroupOfContainer(background, cookieStoreId) {
        const Groups = await background.import('/js/groups.js');
        const group = await Groups.add(undefined, [], 'Group');
        const told = [];

        await Groups.update(group.id, {newTabContainer: cookieStoreId});

        Groups.on('updated', ({groupId, changeInfo}) => told.push([groupId, changeInfo.newTabContainer]));

        return {group, told};
    }

    test('The container of a group gets another color', async t => {
        const {profile, background, workId} = await startAddon(t);
        const {group, told} = await addGroupOfContainer(background, workId);

        await profile.settled();
        await background.browser.contextualIdentities.update(workId, {color: 'blue'});
        await profile.settled();

        assert.deepEqual(told, [[group.id, workId]]);
        assert.deepEqual(background.uncaught, []);
    });

    test('The title of the temporary container of a group changes', async t => {
        const {profile, background} = await startAddon(t);
        const Constants = await background.import('/js/constants.js');
        const Settings = await background.import('/js/settings.js');
        const {group, told} = await addGroupOfContainer(background, Constants.TEMPORARY_CONTAINER);

        await profile.settled();
        await Settings.save({temporaryContainerTitle: 'Tmp'});
        await profile.settled();

        assert.deepEqual(told, [[group.id, Constants.TEMPORARY_CONTAINER]]);
        assert.deepEqual(background.uncaught, []);
    });
});

// The scenes of the container of a tab in a group (docs/DESIGN-GROUPS.md §9): a profile with the containers Work and
// Bank and one window. A tab of the browser is made by `browser.tabs.create` of the background, past `Tabs.create` of
// the add-on: to the add-on that is a tab somebody else opened, and its events come in the order
// docs/BEHAVIOR-CREATE-TABS.md §23 tells. A tab loads an address by `browser.tabs.update`, as when the user types it
// into the address bar.
const BANK = {name: 'Bank', icon: 'dollar', color: 'green'};
const WORK_ID = 'firefox-container-6';
const BANK_ID = 'firefox-container-7';
const NO_CONTAINER = 'firefox-default';
const SITE = 'https://example.com/';
const FIRST_URL = `${SITE}first`;
const NEW_URL = `${SITE}new`;
const KEEPS_IN_WORK = {newTabContainer: WORK_ID};
const REOPENS_IN_WORK = {newTabContainer: WORK_ID, ifDifferentContainerReOpen: true};

// makes a group as the add-on makes one, with the keys of the test over it
async function loadGroupMaker(t) {
    const {create} = await launch(t).addon.background().import('/js/groups.js');

    return (id, keys = {}) => ({...create(id, id), ...keys});
}

// one window whose tab `first`, without a container, is a tab of the group loaded there, as the other tabs are unless
// they name a session of their own; `windowGroupId: null` is a window without a group; `containers` come after Work
// and Bank
async function launchProfile(t, {groups, windowGroupId = groups[0].id, tabs = [], stored = {}, extensions = [], containers = []}) {
    let session = {};

    if (windowGroupId) {
        session = {groupId: windowGroupId};
    }

    const tabsOfWindow = [{name: 'first', url: FIRST_URL, active: true}, ...tabs].map(tab => ({session, ...tab}));

    return launch(t, {
        containers: [WORK, BANK, ...containers],
        extensions,
        windows: [{session, tabs: tabsOfWindow}],
        storage: {local: {...await loadFreshData(t), groups, ...stored}},
    });
}

// the add-on at work in that profile
async function startInWindow(t, options) {
    const profile = await launchProfile(t, options);
    const background = profile.addon.background();

    await background.import('/background.js');
    await profile.settled();

    const {windowId} = await background.browser.tabs.get(profile.tab('first'));

    return {profile, background, windowId};
}

// a tab the add-on did not create
async function openTab(profile, background, createProperties) {
    const tab = await background.browser.tabs.create(createProperties);

    await profile.settled();

    return tab;
}

async function loadAddress(profile, background, tabId, url) {
    await background.browser.tabs.update(tabId, {url});
    await profile.settled();
}

// the tabs of a group in the order of the strip
async function tabsOf(background, groupId) {
    const Groups = await background.import('/js/groups.js');
    const {group} = await Groups.load(groupId, true);

    return group.tabs;
}

// the tabs of the profile that show an address, whatever group they are in
const tabsOfAddress = (profile, url) => profile.snapshot().windows.flatMap(win => win.tabs).filter(tab => tab.url === url);

const addressAndCookieStoreId = tab => [tab.url, tab.cookieStoreId];
const idAddressAndCookieStoreId = tab => [tab.id, tab.url, tab.cookieStoreId];

describe('An open tab of a group keeps its container unless the group reopens it', () => {
    const OPEN_URL = `${SITE}open`;
    const TEMPORARY_ID = 'firefox-container-8';

    const reopensExcluding = cookieStoreId => ({...REOPENS_IN_WORK, excludeContainersForReOpen: [cookieStoreId]});

    for (const [row, groupKeys, cookieStoreId, expectedCookieStoreId] of [
        ['keeps the containers of tabs, no container', KEEPS_IN_WORK, NO_CONTAINER, NO_CONTAINER],
        ['keeps the containers of tabs, `Bank`', KEEPS_IN_WORK, BANK_ID, BANK_ID],
        ['reopens the tabs of other containers, no container', REOPENS_IN_WORK, NO_CONTAINER, WORK_ID],
        ['reopens the tabs of other containers, `Bank`', REOPENS_IN_WORK, BANK_ID, WORK_ID],
        ['reopens them, `Bank` excluded', reopensExcluding(BANK_ID), BANK_ID, BANK_ID],
        ['reopens them, "no container" excluded', reopensExcluding(NO_CONTAINER), NO_CONTAINER, NO_CONTAINER],
        ['reopens the tabs of other containers, `Work`', REOPENS_IN_WORK, WORK_ID, WORK_ID],
        ['reopens the tabs of other containers, a temporary container', REOPENS_IN_WORK, TEMPORARY_ID, TEMPORARY_ID],
    ]) {
        test(`An open tab of a group loads an address: ${row}`, async t => {
            const makeGroup = await loadGroupMaker(t);
            const {temporaryContainerTitle} = await loadFreshData(t);
            const {profile, background} = await startInWindow(t, {
                groups: [makeGroup('of-work', groupKeys)],
                containers: [{name: `${temporaryContainerTitle} 8`, icon: 'chill', color: 'toolbar'}],
                tabs: [{name: 'open', url: OPEN_URL, cookieStoreId}],
            });
            const openId = profile.tab('open');

            await loadAddress(profile, background, openId, NEW_URL);

            const [, tab] = await tabsOf(background, 'of-work');
            const staysInContainer = expectedCookieStoreId === cookieStoreId;

            assert.deepEqual([tab.url, tab.cookieStoreId, tab.id === openId], [NEW_URL, expectedCookieStoreId, staysInContainer]);
            assert.deepEqual(background.uncaught, []);
        });
    }

    test('A group without a container that reopens', async t => {
        const makeGroup = await loadGroupMaker(t);
        const {profile, background} = await startInWindow(t, {
            groups: [makeGroup('reopens', {ifDifferentContainerReOpen: true})],
            tabs: [{name: 'open', url: OPEN_URL, cookieStoreId: BANK_ID}],
        });
        const openId = profile.tab('open');

        await loadAddress(profile, background, openId, NEW_URL);

        const [, tab] = await tabsOf(background, 'reopens');

        assert.deepEqual([tab.url, tab.cookieStoreId, tab.id === openId], [NEW_URL, NO_CONTAINER, false]);
        assert.deepEqual(background.uncaught, []);
    });

    for (const [row, groupKeys, expectedCookieStoreId] of [
        ['keeps the containers of tabs', KEEPS_IN_WORK, NO_CONTAINER],
        ['reopens the tabs of other containers', REOPENS_IN_WORK, WORK_ID],
    ]) {
        test(`An open tab is moved into a group: ${row}`, async t => {
            const makeGroup = await loadGroupMaker(t);
            const {profile, background} = await startInWindow(t, {
                groups: [makeGroup('in-window'), makeGroup('of-work', groupKeys)],
                tabs: [{name: 'open', url: OPEN_URL}],
            });
            const Tabs = await background.import('/js/tabs.js');
            const openId = profile.tab('open');

            await Tabs.move([openId], 'of-work');
            await profile.settled();

            const [tab, ...otherTabs] = await tabsOf(background, 'of-work');
            const staysInContainer = expectedCookieStoreId === NO_CONTAINER;

            assert.deepEqual([tab.url, tab.cookieStoreId, tab.id === openId, otherTabs], [OPEN_URL, expectedCookieStoreId, staysInContainer, []]);
            assert.deepEqual(background.uncaught, []);
        });
    }
});

describe('A group decides the container of a tab of the web alone', () => {
    const OTHER_EXTENSION = {id: 'other@example.com', name: 'Other'};

    // the address the add-on keeps a page of an extension by: the id of the extension in place of its uuid
    const PAGE_OF_EXTENSION = `moz-extension://${OTHER_EXTENSION.id}/page.html`;

    for (const [row, url, savedCookieStoreId, expectedCookieStoreId] of [
        ['`https://example.com/`', SITE, BANK_ID, WORK_ID],
        ['`view-source:https://example.com/`', `view-source:${SITE}`, BANK_ID, WORK_ID],
        ['`file:///C:/page.html`', 'file:///C:/page.html', BANK_ID, BANK_ID],
        ['`data:text/plain,hello`', 'data:text/plain,hello', null, NO_CONTAINER],
        ['a page of another extension', PAGE_OF_EXTENSION, null, NO_CONTAINER],
        ['`about:blank`', 'about:blank', null, NO_CONTAINER],
        ['`about:config`', 'about:config', BANK_ID, NO_CONTAINER],
    ]) {
        test(`A saved tab of another address comes back: ${row}`, async t => {
            const makeGroup = await loadGroupMaker(t);
            const savedTab = {url, title: 'Saved', ...savedCookieStoreId && {cookieStoreId: savedCookieStoreId}};
            const {profile, background} = await startInWindow(t, {
                groups: [makeGroup('in-window'), {...makeGroup('archived', REOPENS_IN_WORK), isArchive: true, tabs: [savedTab]}],
                extensions: [OTHER_EXTENSION],
            });
            const Groups = await background.import('/js/groups.js');

            await Groups.archiveToggle('archived');
            await profile.settled();

            const tabs = await tabsOf(background, 'archived');

            assert.deepEqual(tabs.map(addressAndCookieStoreId), [[url, expectedCookieStoreId]]);
            assert.deepEqual(background.uncaught, []);
        });
    }

    test('An open tab of another address is moved into a group', async t => {
        const makeGroup = await loadGroupMaker(t);
        const {profile, background, windowId} = await startInWindow(t, {
            groups: [makeGroup('in-window'), makeGroup('of-work', REOPENS_IN_WORK)],
            extensions: [OTHER_EXTENSION],
        });
        const Tabs = await background.import('/js/tabs.js');
        const extensions = await background.browser.management.getAll();
        const {hostPermissions: [pagesOfExtension]} = extensions.find(extension => extension.id === OTHER_EXTENSION.id);

        const opened = await openTab(profile, background, {windowId, openerTabId: profile.tab('first'), url: pagesOfExtension.replace('*', 'page.html')});

        await Tabs.move([opened.id], 'of-work');
        await profile.settled();

        const tabs = await tabsOf(background, 'of-work');

        assert.deepEqual(tabs.map(idAddressAndCookieStoreId), [[opened.id, PAGE_OF_EXTENSION, NO_CONTAINER]]);
        assert.deepEqual(background.uncaught, []);
    });
});

describe('A tab created in a group gets its container by the settings of the group', () => {
    const SAVED_URL = `${SITE}saved`;

    // a tab of the group `of-work` without a container; the group is not loaded, so it can be removed and archived
    const SAVED_TAB = {name: 'saved', url: SAVED_URL, hidden: true, session: {groupId: 'of-work'}};

    // the add-on at work with the options page open: `send` is a call of a module the page makes, `post` a message of it
    async function startWithOptionsPage(t, options) {
        const profile = await launchProfile(t, options);
        const page = profile.addon.open('/options/options.html'); // before the start: the add-on meets its tab as it reads the tabs
        const background = profile.addon.background();

        await background.import('/background.js');
        await profile.settled();

        const {postMessage: post, sendMessageModule: send} = (await page.import('/js/messages.js')).connectToBackground('containers.test', []);

        return {profile, background, post, send};
    }

    async function removeAndUndo({profile, background}) {
        const Groups = await background.import('/js/groups.js');

        await Groups.remove(['of-work']);
        await profile.settled();
        await Groups.restore('of-work');
        await profile.settled();
    }

    async function archiveAndBack({profile, background}) {
        const Groups = await background.import('/js/groups.js');

        await Groups.archiveToggle('of-work');
        await profile.settled();
        await Groups.archiveToggle('of-work');
        await profile.settled();
    }

    async function saveBackupCloseAndRestore({profile, background, post, send}) {
        post('create-backup', {includeFavIconUrl: false, includeThumbnail: false}); // no answer is waited for: it comes after the Save As dialog
        await profile.settled();
        profile.user.answerSaveAs(true);
        await profile.settled();

        const backup = JSON.parse(await Array.from(profile.downloadedFiles.values()).at(-1).text());

        await background.browser.tabs.remove(profile.tab('saved'));
        await profile.settled();

        send('BG.restoreBackup', backup, false); // no answer comes: the add-on reloads
        await profile.settled();
    }

    test('The tab that stands in for the tabs of a group', async t => {
        const {create} = await launch(t).addon.background().import('/js/groups.js');
        const profile = launch(t, {
            containers: [WORK],
            windows: [{session: {groupId: 'of-work'}, tabs: [
                {name: 'only', url: 'https://example.com/only', active: true, session: {groupId: 'of-work'}, cookieStoreId: WORK_ID},
            ]}],
            storage: {local: {...await loadFreshData(t), groups: [{...create('of-work', 'Of Work'), newTabContainer: WORK_ID}, create('other', 'Other')]}},
        });
        const background = profile.addon.background();

        await background.import('/background.js');
        await profile.settled();

        const Groups = await background.import('/js/groups.js');
        const Tabs = await background.import('/js/tabs.js');

        await Tabs.move([profile.tab('only')], 'other');
        await profile.settled();

        const {group} = await Groups.load('of-work', true);

        assert.deepEqual(group.tabs.map(tab => [tab.active, tab.cookieStoreId]), [[true, WORK_ID]]);
        assert.deepEqual(background.uncaught, []);
    });

    test('A new tab of a group', async t => {
        const makeGroup = await loadGroupMaker(t);
        const {profile, background} = await startInWindow(t, {groups: [makeGroup('of-work', KEEPS_IN_WORK)]});
        const Tabs = await background.import('/js/tabs.js');

        const tab = await Tabs.add('of-work');

        await profile.settled();

        assert.equal(tab.cookieStoreId, WORK_ID);
        assert.deepEqual(background.uncaught, []);
    });

    for (const [row, groupKeys, expectedCookieStoreId] of [
        ['keeps the containers of tabs', KEEPS_IN_WORK, BANK_ID],
        ['reopens the tabs of other containers', REOPENS_IN_WORK, WORK_ID],
    ]) {
        test(`A new tab in a container the user names: ${row}`, async t => {
            const makeGroup = await loadGroupMaker(t);
            const {profile, background} = await startInWindow(t, {groups: [makeGroup('of-work', groupKeys)]});
            const Tabs = await background.import('/js/tabs.js');

            const tab = await Tabs.add('of-work', BANK_ID);

            await profile.settled();

            assert.equal(tab.cookieStoreId, expectedCookieStoreId);
            assert.deepEqual(background.uncaught, []);
        });
    }

    for (const [row, saveAndCreateAnew] of [
        ['the group is removed, and the removal is undone', removeAndUndo],
        ['the group is archived and taken out of the archive', archiveAndBack],
        ['a backup is saved, the tab is closed, and the backup is restored', saveBackupCloseAndRestore],
    ]) {
        test(`A saved tab without a container comes back: ${row}`, async t => {
            const makeGroup = await loadGroupMaker(t);
            const addon = await startWithOptionsPage(t, {groups: [makeGroup('in-window'), makeGroup('of-work', KEEPS_IN_WORK)], tabs: [SAVED_TAB]});
            const savedId = addon.profile.tab('saved');

            await saveAndCreateAnew(addon);

            const [tab, ...otherTabs] = tabsOfAddress(addon.profile, SAVED_URL);

            assert.deepEqual([tab.cookieStoreId, tab.id === savedId, otherTabs], [NO_CONTAINER, false, []]);
        });
    }

    test('A saved tab comes back into a group that reopens', async t => {
        const makeGroup = await loadGroupMaker(t);
        const addon = await startWithOptionsPage(t, {groups: [makeGroup('in-window'), makeGroup('of-work', REOPENS_IN_WORK)], tabs: [SAVED_TAB]});
        const savedId = addon.profile.tab('saved');

        await removeAndUndo(addon);

        const [tab, ...otherTabs] = tabsOfAddress(addon.profile, SAVED_URL);

        assert.deepEqual([tab.cookieStoreId, tab.id === savedId, otherTabs], [WORK_ID, false, []]);
        assert.deepEqual(addon.background.uncaught, []);
    });
});

describe('A new tab without a container gets the container of the group', () => {
    test('A tab the browser opens in the window of a group: with no opener, without a container', async t => {
        const makeGroup = await loadGroupMaker(t);
        const {profile, background, windowId} = await startInWindow(t, {groups: [makeGroup('of-work', KEEPS_IN_WORK)]});

        const opened = await openTab(profile, background, {windowId});

        await loadAddress(profile, background, opened.id, NEW_URL);

        const tabs = await tabsOf(background, 'of-work');

        assert.deepEqual(tabs.map(addressAndCookieStoreId), [[FIRST_URL, NO_CONTAINER], [NEW_URL, WORK_ID]]);
        assert.deepEqual(background.uncaught, []);
    });

    test('A tab the browser opens in the window of a group: from a tab of the group that is without a container', async t => {
        const makeGroup = await loadGroupMaker(t);
        const {profile, background, windowId} = await startInWindow(t, {groups: [makeGroup('of-work', KEEPS_IN_WORK)]});
        const firstId = profile.tab('first');

        const opened = await openTab(profile, background, {windowId, openerTabId: firstId, url: NEW_URL});

        const tabs = await tabsOf(background, 'of-work');

        assert.deepEqual(tabs.map(idAddressAndCookieStoreId), [[firstId, FIRST_URL, NO_CONTAINER], [opened.id, NEW_URL, NO_CONTAINER]]);
        assert.deepEqual(background.uncaught, []);
    });

    test('A tab the browser opens in the window of a group: from a tab of the group that is in the container `Bank`', async t => {
        const makeGroup = await loadGroupMaker(t);
        const {profile, background, windowId} = await startInWindow(t, {
            groups: [makeGroup('of-work', KEEPS_IN_WORK)],
            tabs: [{name: 'boxed', url: `${SITE}boxed`, cookieStoreId: BANK_ID}],
        });
        const boxedId = profile.tab('boxed');

        // the browser gives such a tab the container of the page that opened it (docs/BEHAVIOR-CREATE-TABS.md §76)
        const opened = await openTab(profile, background, {windowId, openerTabId: boxedId, cookieStoreId: BANK_ID, url: NEW_URL});

        const tabs = await tabsOf(background, 'of-work');

        assert.deepEqual(tabs.map(idAddressAndCookieStoreId), [
            [profile.tab('first'), FIRST_URL, NO_CONTAINER],
            [boxedId, `${SITE}boxed`, BANK_ID],
            [opened.id, NEW_URL, BANK_ID],
        ]);
        assert.deepEqual(background.uncaught, []);
    });

    test('A tab the browser opens in the window of a group: again after it was closed as a tab of the group without a container', async t => {
        const CLOSED_URL = `${SITE}closed`;
        const makeGroup = await loadGroupMaker(t);
        const {profile, background} = await startInWindow(t, {
            groups: [makeGroup('of-work', KEEPS_IN_WORK)],
            tabs: [{name: 'closed', url: CLOSED_URL}],
        });

        await profile.user.closeTab(profile.tab('closed'));
        await profile.settled();

        const {tab: restored} = await background.browser.sessions.restore();

        await profile.settled();

        const tabs = await tabsOf(background, 'of-work');

        assert.deepEqual(tabs.map(idAddressAndCookieStoreId), [[profile.tab('first'), FIRST_URL, NO_CONTAINER], [restored.id, CLOSED_URL, NO_CONTAINER]]);
        assert.deepEqual(background.uncaught, []);
    });

    test('A new tab of a group that excludes the tabs without a container', async t => {
        const makeGroup = await loadGroupMaker(t);
        const reopensButNoContainer = {...KEEPS_IN_WORK, ifDifferentContainerReOpen: true, excludeContainersForReOpen: [NO_CONTAINER]};
        const {profile, background, windowId} = await startInWindow(t, {groups: [makeGroup('of-work', reopensButNoContainer)]});

        const opened = await openTab(profile, background, {windowId});

        await loadAddress(profile, background, opened.id, NEW_URL);

        const tabs = await tabsOf(background, 'of-work');

        assert.deepEqual(tabs.map(idAddressAndCookieStoreId), [[profile.tab('first'), FIRST_URL, NO_CONTAINER], [opened.id, NEW_URL, NO_CONTAINER]]);
        assert.deepEqual(background.uncaught, []);
    });

    test('A new tab is caught by another group', async t => {
        const CAUGHT_URL = 'https://example.org/caught';
        const makeGroup = await loadGroupMaker(t);
        const {profile, background, windowId} = await startInWindow(t, {
            groups: [makeGroup('in-window'), makeGroup('catcher', {...KEEPS_IN_WORK, catchTabRules: 'example\\.org'})],
        });

        const opened = await openTab(profile, background, {windowId});

        await loadAddress(profile, background, opened.id, CAUGHT_URL);

        const tabsOfCatcher = await tabsOf(background, 'catcher');
        const tabsInWindow = await tabsOf(background, 'in-window');

        assert.deepEqual(tabsOfCatcher.map(addressAndCookieStoreId), [[CAUGHT_URL, WORK_ID]]);
        assert.deepEqual(tabsInWindow.map(addressAndCookieStoreId), [[FIRST_URL, NO_CONTAINER]]);
        assert.deepEqual(background.uncaught, []);
    });

    test('The tab of a new window that gets a group', async t => {
        const makeGroup = await loadGroupMaker(t);
        const {profile, background} = await startInWindow(t, {
            groups: [makeGroup('in-window')],
            stored: {createNewGroupWhenOpenNewWindow: true, defaultGroupProps: KEEPS_IN_WORK},
        });

        const newWindow = await background.browser.windows.create();

        await profile.settled();

        const [tabOfWindow] = await background.browser.tabs.query({windowId: newWindow.id});

        await loadAddress(profile, background, tabOfWindow.id, NEW_URL);

        const groupOfWindow = profile.snapshot().storage.local.groups.at(-1);
        const tabs = await tabsOf(background, groupOfWindow.id);

        assert.equal(groupOfWindow.newTabContainer, WORK_ID);
        assert.deepEqual(tabs.map(addressAndCookieStoreId), [[NEW_URL, WORK_ID]]);
        assert.deepEqual(background.uncaught, []);
    });

    test('A tab is new until its first load', async t => {
        const makeGroup = await loadGroupMaker(t);
        const {profile, background, windowId} = await startInWindow(t, {groups: [makeGroup('in-window')]});
        const Groups = await background.import('/js/groups.js');

        const opened = await openTab(profile, background, {windowId});

        await loadAddress(profile, background, opened.id, `${SITE}loaded`);

        await Groups.update('in-window', KEEPS_IN_WORK);
        await profile.settled();

        await loadAddress(profile, background, opened.id, NEW_URL);

        const tabs = await tabsOf(background, 'in-window');

        assert.deepEqual(tabs.map(idAddressAndCookieStoreId), [[profile.tab('first'), FIRST_URL, NO_CONTAINER], [opened.id, NEW_URL, NO_CONTAINER]]);
        assert.deepEqual(background.uncaught, []);
    });

    test('A new tab shows a page of an add-on first', async t => {
        const NEW_TAB_ADDON = {id: 'new-tab-page@example.com', name: 'New tab page'};
        const makeGroup = await loadGroupMaker(t);
        const {profile, background, windowId} = await startInWindow(t, {
            groups: [makeGroup('of-work', KEEPS_IN_WORK)],
            extensions: [NEW_TAB_ADDON],
        });
        const extensions = await background.browser.management.getAll();
        const {hostPermissions: [pagesOfAddon]} = extensions.find(extension => extension.id === NEW_TAB_ADDON.id);

        const opened = await openTab(profile, background, {windowId});

        await loadAddress(profile, background, opened.id, pagesOfAddon.replace('*', 'newtab.html'));
        await loadAddress(profile, background, opened.id, NEW_URL);

        const tabs = await tabsOf(background, 'of-work');

        assert.deepEqual(tabs.map(addressAndCookieStoreId), [[FIRST_URL, NO_CONTAINER], [NEW_URL, WORK_ID]]);
        assert.deepEqual(background.uncaught, []);
    });

    test('A new tab is moved into a group', async t => {
        const makeGroup = await loadGroupMaker(t);
        const {profile, background, windowId} = await startInWindow(t, {groups: [makeGroup('of-work', KEEPS_IN_WORK)], windowGroupId: null});
        const Tabs = await background.import('/js/tabs.js');

        const opened = await openTab(profile, background, {windowId, active: false});

        await Tabs.move([opened.id], 'of-work');
        await profile.settled();

        const movedTabs = await tabsOf(background, 'of-work');

        assert.deepEqual(movedTabs.map(tab => [tab.id, tab.cookieStoreId]), [[opened.id, NO_CONTAINER]]);

        await loadAddress(profile, background, opened.id, NEW_URL);

        const loadedTabs = await tabsOf(background, 'of-work');

        assert.deepEqual(loadedTabs.map(addressAndCookieStoreId), [[NEW_URL, WORK_ID]]);
        assert.deepEqual(background.uncaught, []);
    });

    // no group needs the requests, so nothing holds the load: the address comes while the add-on still waits in its
    // handler of tabs.onCreated (docs/BEHAVIOR-CREATE-TABS.md §23)
    test('A tab that loads an address right at its birth', async t => {
        const makeGroup = await loadGroupMaker(t);
        const {profile, background, windowId} = await startInWindow(t, {groups: [makeGroup('in-window')]});
        const Groups = await background.import('/js/groups.js');

        const opened = await openTab(profile, background, {windowId, url: `${SITE}at-birth`});

        await Groups.update('in-window', KEEPS_IN_WORK);
        await profile.settled();

        await loadAddress(profile, background, opened.id, NEW_URL);

        const tabs = await tabsOf(background, 'in-window');

        assert.deepEqual(tabs.map(idAddressAndCookieStoreId), [[profile.tab('first'), FIRST_URL, NO_CONTAINER], [opened.id, NEW_URL, NO_CONTAINER]]);
        assert.deepEqual(background.uncaught, []);
    });

    test('A tab born unloaded on an address of the web', async t => {
        const makeGroup = await loadGroupMaker(t);
        const {profile, background, windowId} = await startInWindow(t, {groups: [makeGroup('of-work', KEEPS_IN_WORK)]});

        const opened = await openTab(profile, background, {windowId, url: NEW_URL, title: 'Unloaded', discarded: true, active: false});

        await background.browser.tabs.update(opened.id, {active: true});
        await profile.settled();

        const tabs = await tabsOf(background, 'of-work');

        assert.deepEqual(tabs.map(tab => [...idAddressAndCookieStoreId(tab), tab.discarded]), [
            [profile.tab('first'), FIRST_URL, NO_CONTAINER, false],
            [opened.id, NEW_URL, NO_CONTAINER, false],
        ]);
        assert.deepEqual(background.uncaught, []);
    });

    test('A tab created while the add-on starts', async t => {
        const makeGroup = await loadGroupMaker(t);
        const profile = await launchProfile(t, {groups: [makeGroup('of-work', KEEPS_IN_WORK)]});
        const background = profile.addon.background();

        await background.import('/background.js');

        // the start builds the menus before it puts its listeners on
        for (let turn = 0; !profile.calls('menus.create').length; turn++) {
            assert.ok(turn < 10_000, 'the start has built no menus');
            await new Promise(resolve => setImmediate(resolve));
        }

        const {windowId} = await background.browser.tabs.get(profile.tab('first'));
        const opened = await background.browser.tabs.create({windowId, active: false});

        assert.notEqual(profile.addon.localStorage['Background/inited'], 'true', 'the start is over already');

        await profile.settled();
        await loadAddress(profile, background, opened.id, NEW_URL);

        const tabs = await tabsOf(background, 'of-work');

        assert.deepEqual(tabs.map(idAddressAndCookieStoreId), [[profile.tab('first'), FIRST_URL, NO_CONTAINER], [opened.id, NEW_URL, NO_CONTAINER]]);
        assert.deepEqual(background.uncaught, []);
    });
});

describe('The add-on waits for the containers of the browser', () => {
    // a call of the browser refuses `times` times and then answers; `onRefusal` runs at every refusal
    function refuse(api, method, times, onRefusal = () => {}) {
        const answer = api[method];
        let refusals = 0;

        api[method] = async (...args) => {
            if (refusals < times) {
                refusals++;
                onRefusal();
                throw new Error('An unexpected error occurred');
            }

            return answer.apply(api, args);
        };
    }

    test('The browser refuses its containers at the start', async t => {
        const WORK_ID = 'firefox-container-6';
        const {create} = await launch(t).addon.background().import('/js/groups.js');
        const group = {...create('the-group', 'Group'), newTabContainer: WORK_ID, catchTabContainers: [WORK_ID]};
        const profile = launch(t, {containers: [WORK], storage: {local: {...await loadFreshData(t), groups: [group]}}});
        const background = profile.addon.background();
        const storedAtLaunch = profile.snapshot().storage.local;
        const storedAtRefusals = [];

        refuse(background.browser.contextualIdentities, 'query', 3, () => storedAtRefusals.push(profile.snapshot().storage.local));

        await background.import('/background.js');
        await profile.settled();

        const [{newTabContainer, catchTabContainers}] = profile.snapshot().storage.local.groups;

        assert.deepEqual(storedAtRefusals, [storedAtLaunch, storedAtLaunch, storedAtLaunch]);
        assert.ok(profile.calls('menus.create').length, 'the start has built no menus');
        assert.deepEqual([newTabContainer, catchTabContainers], [WORK_ID, [WORK_ID]]);
        assert.deepEqual(background.uncaught, []);
    });

    test('The browser does not tell its containers for 30 seconds', async t => {
        const profile = launch(t, {containers: [WORK], storage: {local: await loadFreshData(t)}});
        const background = profile.addon.background();
        const storedAtLaunch = profile.snapshot().storage.local;
        let refusals = 0;

        refuse(background.browser.contextualIdentities, 'query', Infinity, () => refusals++);

        await assert.rejects(background.import('/background.js'), /An unexpected error occurred/);
        await profile.settled();

        const {Errors} = await background.import('/js/logger.js');
        const savedErrors = Errors.get().map(({prefix, args}) => [prefix, args.map(arg => arg.message)]);

        // an attempt every 50 ms
        assert.equal(refusals, 600);
        assert.deepEqual(savedErrors, [['Containers.loadContainers', ['An unexpected error occurred']]]);
        assert.deepEqual(profile.snapshot().storage.local, storedAtLaunch);
    });

    test('The browser refuses its colors and icons at the start', async t => {
        const profile = launch(t, {storage: {local: await loadFreshData(t)}});
        const page = profile.addon.open('/options/options.html');
        const background = profile.addon.background();
        const {contextualIdentities} = background.browser;

        // two refusals: the colors at the first read, the icons at the second one
        refuse(contextualIdentities, 'getSupportedColors', 1);
        refuse(contextualIdentities, 'getSupportedIcons', 1);

        await background.import('/background.js');
        await profile.settled();

        const Groups = await background.import('/js/groups.js');
        const {sendMessageModule} = (await page.import('/js/messages.js')).connectToBackground('containers.test', []);
        const [{icon: firstIcon}] = await contextualIdentities.getSupportedIcons();
        const described = {name: 'Work', color: 'orange', icon: 'robot', cookieStoreId: 'firefox-container-90'};

        // no answer comes: the add-on reloads
        sendMessageModule('BG.restoreBackup', {
            groups: [{...Groups.create('the-group', 'Group'), newTabContainer: described.cookieStoreId}],
            containers: {[described.cookieStoreId]: described},
        }, false);
        await profile.settled();

        assert.deepEqual(profile.snapshot().containers.map(({name, color, icon}) => [name, color, icon]), [['Work', 'orange', firstIcon]]);
    });
});
