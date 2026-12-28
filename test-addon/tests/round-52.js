import {Test} from '../test.js';

export const note = `Round 52 - the colors and the icons the browser has for a container. What
contextualIdentities.getSupportedColors() and getSupportedIcons() answer, the names in the order of the
answer (R52.01). contextualIdentities.create with a color and with an icon the answers do not name - is it
refused, and with which message -, and with the first color and the first icon of the answers (R52.02).
create with toolbar and with turquoise, the names two colors had before Firefox 153: does an answer name
them, is the container created, and with which color it comes back (R52.03). The facts behind toSupportedLook of
containers.js of STG, which gives a color and an icon the browser has not one of the answers. No
window scene; every call is a line of the log, with what it resolved or was refused with. The expectations
are the facts of BEHAVIOR-CREATE-TABS.md 74, the lists are those of Firefox 163: the icon robot is new in
Firefox 162, an older browser gives a MISMATCH on the icons. Every container a test made is removed when it
ends. Needs the cookies and contextualIdentities permissions.`;

const NAME_PREFIX = 'stg-test-52 ';
const LOOK = {color: 'blue', icon: 'fingerprint'};
const ABSENT_COLOR = 'no-such-color';
const ABSENT_ICON = 'no-such-icon';
const CURRENT_BY_FORMER_COLOR = {toolbar: 'gray', turquoise: 'cyan'};
const RECORDED = {
    colors: ['gray', 'yellow', 'orange', 'red', 'pink', 'purple', 'violet', 'blue', 'cyan', 'green'],
    icons: ['fingerprint', 'briefcase', 'dollar', 'cart', 'vacation', 'gift', 'food', 'fruit', 'pet', 'tree', 'chill', 'circle', 'fence', 'robot'],
};

const isOwn = identity => identity.name.startsWith(NAME_PREFIX);

class SupportedLooksTest extends Test {
    // there is no state table: the action goes into the event log as its own line, so what the calls gave is
    // read under the action; the line is written ahead of the action, so sequence() starts after it
    act(text) {
        this.record('action', text, 0);
        super.act(text);
    }

    // a call as a line of the log: what it resolved with, printed by `print`, or the message it was refused with.
    // Gives the value, null for a refused call
    async call(label, run, print) {
        try {
            const value = await run();

            this.record(label, `resolved  ${print(value)}`);

            return value;
        } catch (error) {
            this.record(label, `rejected  ${error.message}`);

            return null;
        }
    }

    create(look) {
        return this.call(
            `create(${JSON.stringify(look)})`,
            () => browser.contextualIdentities.create({name: `${NAME_PREFIX}a`, ...LOOK, ...look}),
            ({color, icon}) => `color ${color}, icon ${icon}`,
        );
    }

    // the names of the colors and of the icons the browser tells
    async supportedNames() {
        const colors = await browser.contextualIdentities.getSupportedColors();
        const icons = await browser.contextualIdentities.getSupportedIcons();

        return {colors: colors.map(({color}) => color), icons: icons.map(({icon}) => icon)};
    }

    async removeOwnContainers() {
        const own = (await browser.contextualIdentities.query({})).filter(isOwn);

        for (const identity of own) {
            await browser.contextualIdentities.remove(identity.cookieStoreId).catch(() => {});
        }

        return own.length;
    }

    async close() {
        await this.removeOwnContainers();
    }
}

export const testClass = SupportedLooksTest;

async function begin(t) {
    t.require('contextualIdentities.getSupportedColors and getSupportedIcons present', Boolean(browser.contextualIdentities?.getSupportedColors && browser.contextualIdentities.getSupportedIcons), 'the browser is older than Firefox 153, or the cookies and contextualIdentities permissions are missing from the manifest');

    const left = await t.removeOwnContainers();

    if (left) {
        t.note(`cleaned up before the test - ${left} container(s) an earlier run left behind`);
    }
}

export const tests = [

{
    id: 'R52.01',
    title: 'contextualIdentities.getSupportedColors() and getSupportedIcons() - the names they answer, in the order of the answer',
    async run(t) {
        await begin(t);

        await t.step('getSupportedColors(), getSupportedIcons()', async () => {
            await t.call('getSupportedColors', () => browser.contextualIdentities.getSupportedColors(), colors => colors.map(({color, colorCode}) => `${color} ${colorCode}`).join(', '));
            await t.call('getSupportedIcons', () => browser.contextualIdentities.getSupportedIcons(), icons => icons.map(({icon}) => icon).join(', '));
        }, {snap: false});

        const {colors, icons} = await t.supportedNames();

        t.expect('the names of the colors, in their order (BEHAVIOR-CREATE-TABS.md §74)', colors, RECORDED.colors);
        t.expect('the names of the icons, in their order (§74)', icons, RECORDED.icons);
    },
},

{
    id: 'R52.02',
    title: 'contextualIdentities.create with a color and with an icon the browser does not name, then with the first color and the first icon it names',
    async run(t) {
        await begin(t);

        const {colors, icons} = await t.supportedNames();

        t.require('the names of the test are not among those of the browser', !colors.includes(ABSENT_COLOR) && !icons.includes(ABSENT_ICON));

        await t.step('create with a color the browser does not name', () => t.create({color: ABSENT_COLOR}), {snap: false});
        t.expect('the color is refused (BEHAVIOR-CREATE-TABS.md §74)', t.sequence(), [`create({"color":"${ABSENT_COLOR}"})  rejected  Invalid color name ${ABSENT_COLOR} for container`]);

        await t.step('create with an icon the browser does not name', () => t.create({icon: ABSENT_ICON}), {snap: false});
        t.expect('the icon is refused (§74)', t.sequence(), [`create({"icon":"${ABSENT_ICON}"})  rejected  Invalid icon ${ABSENT_ICON} for container`]);

        const created = await t.step('create with the first color and the first icon of the answers', () => t.create({color: colors[0], icon: icons[0]}), {snap: false});
        t.expect('the container has them (§74)', [created?.color, created?.icon], [colors[0], icons[0]]);
    },
},

{
    id: 'R52.03',
    title: 'contextualIdentities.create with toolbar and with turquoise, the former names of two colors - is the container created, and with which color it comes back',
    async run(t) {
        await begin(t);

        const {colors} = await t.supportedNames();

        for (const [formerColor, currentColor] of Object.entries(CURRENT_BY_FORMER_COLOR)) {
            const created = await t.step(`create with the color ${formerColor}`, () => t.create({color: formerColor}), {snap: false});

            t.expect(`getSupportedColors does not name ${formerColor} (BEHAVIOR-CREATE-TABS.md §74)`, colors.includes(formerColor), false);
            t.expect(`the container comes back with the color ${currentColor} (§74)`, created?.color, currentColor);
        }
    },
},

];
