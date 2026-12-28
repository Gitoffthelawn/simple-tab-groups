import {StorageTest, KEY, AREAS} from '../storage.js';

const MANY = 40; // the keys of the largest object of the round: a group of STG has two dozen

// the keys of the top level of an area: by their names the alphabetical order is A, M, Z
const TOP_KEYS = Object.freeze({m: 'testOrderM', z: 'testOrderZ', a: 'testOrderA'});
const OWN_TOP_KEYS = Object.values(TOP_KEYS);

// the keys of R50.08-R50.11: the names differ in their last character alone - a letter in both cases, a digit, an
// underscore, a letter outside ASCII. By the code units of the names the order is 1, B, _, a, b, z, é; an alphabet
// has a before B and é before z
const NAME_KEYS = ['b', 'é', '_', 'B', 'z', '1', 'a'].map(last => `testOrder${last}`);

const ALPHABETICAL = 'alphabetical';
const ANOTHER_ORDER = 'another order';
const FIRST_WRITES = 'the order of the first writes';
const ONE_WRITE = 'the order of the one write of the three keys';

// the orders R50.08-R50.11 name an answer by
const WRITES_ORDER = 'the order of the writes';
const BY_CODE_UNITS = 'by the code units of the names';
const BY_ALPHABET = 'by the alphabet of the locale en';
const KEYS_STAY = 'every key where it was';
const WRITTEN_LAST_GAP_CLOSED = 'the written keys last, the others close the gap';
const WRITTEN_LAST_SWAPPED = 'the written keys last, the last key in the place of each';
const REMOVED_GAP_CLOSED = 'the others close the gap';
const REMOVED_SWAPPED = 'the last key in the place of the removed one';
const BACK_LAST = 'the key is last';
const BACK_FIRST = 'the key is first, where it stood before its removal';
const REMOVED_LIST_SWAPPED = 'the last key in the place of each removed one, key by key in the order of the list';
const REMOVED_REVERSE_SWAPPED = 'the last key in the place of each removed one, key by key in the reverse order of the list';

// the order of the keys of a whole area after each action of R50.08-R50.10, area by area: after a write of each key,
// after a write of keys the area holds, after a removal, after a write of the removed key
const ORDER_FACTS = {
    local: {ref: 'BEHAVIOR-STORAGE.md §15', afterWrites: BY_CODE_UNITS, afterWrite: BY_CODE_UNITS, afterRemoval: BY_CODE_UNITS, afterWriteBack: BY_CODE_UNITS},
    session: {ref: 'BEHAVIOR-STORAGE.md §12, §16', afterWrites: WRITES_ORDER, afterWrite: KEYS_STAY, afterRemoval: REMOVED_GAP_CLOSED, afterWriteBack: BACK_LAST},
    sync: {ref: 'BEHAVIOR-STORAGE.md §12, §16', afterWrites: WRITES_ORDER, afterWrite: WRITTEN_LAST_SWAPPED, afterRemoval: REMOVED_SWAPPED, afterWriteBack: BACK_LAST},
};

// the keys of a whole area in the answer of get(), area by area (BEHAVIOR-STORAGE.md §12): after three writes of a
// key each, and after one more write of the three keys in another order
const WHOLE_AREA = {
    local: {fact: 'by their names', afterWrites: ALPHABETICAL, afterOneWrite: ALPHABETICAL},
    session: {fact: 'in the order they were first written in', afterWrites: FIRST_WRITES, afterOneWrite: FIRST_WRITES},
    sync: {fact: 'in the order of the writes, one write of all the keys sets its own', afterWrites: FIRST_WRITES, afterOneWrite: ONE_WRITE},
};

export const note = `Round 50 — the order of the keys the storage gives back. Inside a stored value: an object, a list of
objects and the objects nested in them are written with their keys in a known order and read back; the order is printed
as it was written, as the event of the write carries it in newValue and as get answers. The cases: a flat object, the
same keys written over it in the reverse order, a key added to the object that was read back, a key deleted and
assigned again, names that are whole numbers, a list of objects that hold a list of objects - the groups of STG with
their tabs -, an object of ${MANY} keys. At the top level of an area: three keys written one after another, in an order
that is not the alphabetical one, then the order of the keys in the answer of get(), of get(list) and of get(object of
defaults), each asked in an order of its own, in the changes object of one write of the three keys, and of one removal
of them. A test of each kind per area: storage.local (R50.01, R50.02), storage.session (R50.03, R50.04), storage.sync
(R50.05, R50.06). R50.07 stands last and stops for a browser restart: what storage.local gives back for a value and
for its top level after the browser was closed. R50.08-R50.10, an area each (storage.local, storage.session,
storage.sync), stand before R50.07: which order of the names storage.local has, and what a write and a removal make
of the order of an area. Seven keys whose names differ in their last character alone - b, é, _, B, z, 1, a - are written a key a write. Then the key
that is first in the answer of get() is written alone, the fourth and the second key of the answer are written by one
write, the first key of the answer is removed, and the removed key is written again. After each of the five the keys
of get() are printed, and under them every name their order has among those it may be: "${BY_CODE_UNITS}",
"${BY_ALPHABET}", and what the action may have made of the order before it - "${KEYS_STAY}",
"${WRITTEN_LAST_GAP_CLOSED}", "${WRITTEN_LAST_SWAPPED}" for a write, "${REMOVED_GAP_CLOSED}", "${REMOVED_SWAPPED}" for
the removal, "${BACK_LAST}", "${BACK_FIRST}" for the removed key. Two names may stand for one order there, they are
printed with "=" between them; an expectation compares the keys of the answer with the order the fact names. R50.11
stands after them, storage.sync alone: one removal of a list of keys. The seven keys are written a key a write, the third and the first key of the answer are removed by one call,
then the first and the third key of the answer that follows. After each removal the keys of get() are printed with
the names of their order: "${REMOVED_GAP_CLOSED}", "${REMOVED_LIST_SWAPPED}", "${REMOVED_REVERSE_SWAPPED}". There
is no window scene. In the event log every call is its own
line; a line "written" is the value as the test hands it to the storage, a line "answer" is what a read gave: every
object by the path to it, with the names of its keys in the order the object gives them. The scene is asserted by the
event of a write (BEHAVIOR-STORAGE.md §1, §7, §8), not by a read: the reads are the subject. In R50.01-R50.07 an order
is compared by its name - "the order of the write", "${ALPHABETICAL}", "${ANOTHER_ORDER}" and so on; the named orders of one case
differ from each other, so a name tells them apart, and a case inside a value aborts when two of its names stand for
one order. The expectations are the facts of BEHAVIOR-STORAGE.md: §11, a value
comes back with the keys of every object in the order it was written with, in the three areas and after a restart;
§12, the keys of a whole area, which each area gives its own way; §13, an answer to a list and to an object of
defaults has its keys in the order of the question; §14, the changes of one write and of one removal have the keys in
the order of the call; §15, storage.local gives the keys of a whole area by the code units of their names, whatever
is written and removed; §16, storage.session leaves a key written over where it is and has a removed key written
again as the last one, storage.sync has a key written over as the last one and puts the last key of the area in the
place of a key that leaves; §17, one removal of a list of keys takes them out of storage.sync key by key in the
order of the list. The facts behind a fixed order of the keys in the data of STG: a group and a saved tab keep in
the storage the order of the keys they were written with.`;

class KeyOrderTest extends StorageTest {
    // there is no window scene to find again after a restart
    async reattach() {}

    async close() {
        for (const area of AREAS) {
            await browser.storage[area].remove([...OWN_TOP_KEYS, ...NAME_KEYS]).catch(() => {});
        }

        await super.close();
    }
}

export const testClass = KeyOrderTest;

const FLAT_KEYS = ['title', 'id', 'uploadToCloud', 'iconColor', 'tabs'];

// the names are whole numbers and words: an object gives the whole numbers first, ascending, before any storage
const NUMBER_NAMES = {b: 0, 2: 1, a: 2, 1: 3};

// the groups of STG with their tabs, in small
const GROUPS = [
    {
        title: 'first',
        id: 1,
        tabs: [
            {url: 'url1', title: 'tab1', cookieStoreId: 'container1'},
            {title: 'tab2', url: 'url2'},
        ],
        isArchive: false,
    },
    {id: 2, tabs: [], title: 'second'},
];

// 7 and MANY share no divisor: every name once, in an order that is not the alphabetical one
const MANY_KEYS = Array.from({length: MANY}, (_, index) => `key${String(index * 7 % MANY).padStart(2, '0')}`);

const isObject = value => typeof value === 'object' && value !== null && !Array.isArray(value);
const list = keys => keys.length ? keys.join(', ') : 'no keys';
const objectOf = keys => Object.fromEntries(keys.map((key, index) => [key, index]));

// every object inside a value, by the path to it, with the names of its keys in the order the object gives them
function keysByPath(value, path) {
    if (Array.isArray(value)) {
        return value.flatMap((item, index) => keysByPath(item, `${path}[${index}]`));
    }

    if (isObject(value)) {
        return [
            `${path}: ${list(Object.keys(value))}`,
            ...Object.entries(value).flatMap(([key, item]) => keysByPath(item, `${path}.${key}`)),
        ];
    }

    return [];
}

// the same value with the keys of every object in the alphabetical order
function alphabetical(value) {
    if (Array.isArray(value)) {
        return value.map(alphabetical);
    }

    if (isObject(value)) {
        return Object.fromEntries(Object.keys(value).toSorted().map(key => [key, alphabetical(value[key])]));
    }

    return value;
}

const orderOf = value => keysByPath(value, '').join('\n');

// the name of the order of the keys of `value`, objects inside it included: named - a value with that order by its name
function nameOrder(value, named) {
    return Object.entries(named).find(([, candidate]) => orderOf(candidate) === orderOf(value))?.[0] ?? ANOTHER_ORDER;
}

// the same for a list of keys: named - a list by its name
function nameList(keys, named) {
    return Object.entries(named).find(([, candidate]) => candidate.join() === keys.join())?.[0] ?? ANOTHER_ORDER;
}

// the value an event line holds, with the order of the keys the event came with
const eventValue = shown => JSON.parse(shown.slice(shown.indexOf(' ') + 1));

// the keys of the test in an answer, in the order the answer gives them: an area may hold keys of other tests
const ownTopKeys = (answer, own = OWN_TOP_KEYS) => Object.keys(answer).filter(key => own.includes(key));

// one read of the test key: a line of the log, the answer under it
function readValue(t, area, moment = '') {
    return t.step(`storage.${area}.get(${JSON.stringify(KEY)})${moment}`, async () => {
        const {[KEY]: value} = await browser.storage[area].get(KEY);

        t.record('answer', keysByPath(value, KEY).join('; ') || `${KEY}: no object in the answer`);

        return value;
    });
}

// one read of the whole area: the keys of the test in the order of the answer
function readTopKeys(t, area, moment = '') {
    return t.step(`storage.${area}.get()${moment}`, async () => {
        const keys = ownTopKeys(await browser.storage[area].get());

        t.record('answer', `the keys of the test: ${list(keys)}`);

        return keys;
    });
}

async function inside(t, area) {
    const storage = browser.storage[area];

    t.watch([`storage.${area}.onChanged`]); // the area's own event: the other areas stay out of the log

    await t.step(`storage.${area}.remove(${KEY}) - the scene: the key is not there`, () => storage.remove(KEY));

    let previous = null; // the value of the write before the case at hand

    // one case: the value is written over what the key holds and read back. The first of the named orders is the
    // fact: the order the value has at the write (BEHAVIOR-STORAGE.md §11)
    async function writeAndRead(caseName, value, named) {
        const [expected] = Object.keys(named);
        const orders = Object.values(named).map(orderOf);

        // a case built on an answer of the case before it: an answer in an order nobody foresaw may make two names one order
        t.require(`${caseName}: the named orders differ from each other`, new Set(orders).size === orders.length, 'two names stand for one order');

        await t.step(`storage.${area}.set({${KEY}: …}) - ${caseName}`, async () => {
            t.record('written', keysByPath(value, KEY).join('; '));

            await storage.set({[KEY]: value});
        });

        const event = t.seen.find(change => change.key === KEY);

        t.require(`${caseName}: the write came as an event`, Boolean(event), 'no event of the write');

        const inEvent = nameOrder(eventValue(event.newValue), named);
        const oldValueOrder = event.oldValue.startsWith('object ') ? orderOf(eventValue(event.oldValue)) : event.oldValue;
        const answer = await readValue(t, area);

        t.require(`${caseName}: the read gave the key`, answer !== undefined, 'the key is absent from the answer');

        t.expect(`${area}, ${caseName}: newValue of the event has the keys in ${expected} (BEHAVIOR-STORAGE.md §11)`, inEvent, expected);

        if (previous !== null) {
            t.expect(`${area}, ${caseName}: oldValue of the event has the keys in the order of the write before it (§11)`, oldValueOrder, orderOf(previous));
        }

        t.expect(`${area}, ${caseName}: the answer of get has them in ${expected} (§11)`, nameOrder(answer, named), expected);

        previous = value;

        return answer;
    }

    const first = objectOf(FLAT_KEYS);

    await writeAndRead('a flat object', first, {
        'the order of the write': first,
        [ALPHABETICAL]: alphabetical(first),
    });

    const reversed = objectOf(FLAT_KEYS.toReversed());

    const readReversed = await writeAndRead('the same keys written over it in the reverse order', reversed, {
        'the order of this write': reversed,
        'the order of the first write': first,
        [ALPHABETICAL]: alphabetical(first),
    });

    // read, change, write back: what the add-on does with a group
    const grown = {...readReversed, addedLater: 0};

    const readGrown = await writeAndRead('a key added to the object that was read back', grown, {
        'the order it was read in, the new key last': grown,
        [ALPHABETICAL]: alphabetical(grown),
    });

    const moved = {...readGrown};

    delete moved.id;
    moved.id = readGrown.id;

    await writeAndRead('a key of the object that was read back deleted and assigned again', moved, {
        'the order of this write, the key assigned again last': moved,
        'the order before this write': readGrown,
        [ALPHABETICAL]: alphabetical(moved),
    });

    await writeAndRead('names that are whole numbers, among words', NUMBER_NAMES, {
        'the order the object gives before the write, the whole numbers first': NUMBER_NAMES,
        [ALPHABETICAL]: alphabetical(NUMBER_NAMES),
    });

    await writeAndRead('a list of objects that hold a list of objects', GROUPS, {
        'the order of the write, in every object': GROUPS,
        [`${ALPHABETICAL}, in every object`]: alphabetical(GROUPS),
    });

    const many = objectOf(MANY_KEYS);

    await writeAndRead(`an object of ${MANY} keys`, many, {
        'the order of the write': many,
        [ALPHABETICAL]: alphabetical(many),
    });
}

async function topLevel(t, area) {
    const storage = browser.storage[area];
    const spec = `storage.${area}.onChanged`;
    const {m, z, a} = TOP_KEYS;

    // six orders of three keys, one for each role
    const firstWrites = [m, z, a];
    const byName = [a, m, z];
    const askedList = [z, a, m];
    const askedDefaults = [a, z, m];
    const oneWrite = [z, m, a];
    const removal = [m, a, z];

    // the keys of the last action in the order its events gave them, and how many events there were
    const eventKeys = () => t.seen.filter(change => change.spec === spec && change.key).map(change => change.key);
    const eventCount = () => t.lines.filter(line => line.spec === spec).length;

    t.watch([spec]); // the area's own event: the other areas stay out of the log

    await t.step(`storage.${area}.remove([${list(OWN_TOP_KEYS)}]) - the scene: the keys are not there`, () => storage.remove(OWN_TOP_KEYS));

    await t.step(`storage.${area}.set, a key a write: ${list(firstWrites)}`, async () => {
        for (const key of firstWrites) {
            await storage.set({[key]: 1});
        }
    });

    t.require('the three writes came as events', firstWrites.every(key => eventKeys().includes(key)), `got the events of: ${list(eventKeys())}`);

    // the orders the keys of the test may come in, by their names
    const stored = {
        [FIRST_WRITES]: firstWrites,
        [ONE_WRITE]: oneWrite,
        [ALPHABETICAL]: byName,
    };
    const {fact, afterWrites, afterOneWrite} = WHOLE_AREA[area];

    t.expect(`${area}: get() - the keys of the area come ${fact}: after three writes of a key each (BEHAVIOR-STORAGE.md §12)`,
        nameList(await readTopKeys(t, area), stored), afterWrites);

    {
        const keys = await t.step(`storage.${area}.get([${list(askedList)}])`, async () => {
            const answer = Object.keys(await storage.get(askedList));

            t.record('answer', `the keys: ${list(answer)}`);

            return answer;
        });

        t.expect(`${area}: get(list) - the keys of the answer come in the order of the list (§13)`,
            nameList(keys, {...stored, 'the order of the list': askedList}), 'the order of the list');
    }

    {
        const keys = await t.step(`storage.${area}.get({${askedDefaults.map(key => `${key}: 0`).join(', ')}})`, async () => {
            const answer = Object.keys(await storage.get(objectOf(askedDefaults)));

            t.record('answer', `the keys: ${list(answer)}`);

            return answer;
        });

        t.expect(`${area}: get(object of defaults) - the keys of the answer come in the order of the object (§13)`,
            nameList(keys, {...stored, 'the order of the object': askedDefaults}), 'the order of the object');
    }

    await t.step(`storage.${area}.set({${oneWrite.map(key => `${key}: 2`).join(', ')}}) - one write of the three keys`, () => {
        return storage.set(Object.fromEntries(oneWrite.map(key => [key, 2])));
    });

    t.expect(`${area}: one write of three keys is one event, its changes have the keys in the order of the written object (§14)`,
        [eventCount(), nameList(eventKeys(), stored)], [1, ONE_WRITE]);

    t.expect(`${area}: get() - the keys of the area come ${fact}: after that write (§12)`,
        nameList(await readTopKeys(t, area), stored), afterOneWrite);

    await t.step(`storage.${area}.remove([${list(removal)}]) - one removal of the three keys`, () => storage.remove(removal));

    t.expect(`${area}: one removal of three keys is one event, its changes have the keys in the order of the list (§14)`,
        [eventCount(), nameList(eventKeys(), {...stored, 'the order of the list of the removal': removal})], [1, 'the order of the list of the removal']);
}

const without = (keys, key) => keys.filter(other => other !== key);

// the keys without `key`, the last of them in its place
function withLastInPlaceOf(keys, key) {
    const rest = keys.slice(0, -1);
    const index = keys.indexOf(key);

    if (index < rest.length) {
        rest[index] = keys.at(-1);
    }

    return rest;
}

// the two orders of the names
const byNames = keys => ({
    [BY_CODE_UNITS]: keys.toSorted(),
    [BY_ALPHABET]: keys.toSorted((name, other) => name.localeCompare(other, 'en')),
});

// what one write of `written`, keys the area holds, may make of the order `before`
const afterWrite = (before, written) => ({
    [KEYS_STAY]: before,
    [WRITTEN_LAST_GAP_CLOSED]: written.reduce((keys, key) => [...without(keys, key), key], before),
    [WRITTEN_LAST_SWAPPED]: written.reduce((keys, key) => [...withLastInPlaceOf(keys, key), key], before),
    ...byNames(before),
});

// every name the order of `keys` has among `named`: two names may stand for one order
function namesOf(keys, named) {
    const names = Object.keys(named).filter(name => named[name].join() === keys.join());

    return names.join(' = ') || ANOTHER_ORDER;
}

// one read of the whole area in R50.08-R50.11: the keys of the test in the order of the answer, and under them every
// name that order has. `named` - the orders the answer may come in, each of the keys the test left in the area;
// `fact` - the name of the one the area gives after the action `after`, `ref` - where that fact is written down
async function readNamedOrder(t, area, {after, fact, named, ref = ORDER_FACTS[area].ref}) {
    const [left] = Object.values(named);

    const keys = await t.step(`storage.${area}.get()`, async () => {
        const answer = ownTopKeys(await browser.storage[area].get(), NAME_KEYS);

        t.record('answer', `the keys of the test: ${list(answer)}`);
        t.record('order', namesOf(answer, named));

        return answer;
    });

    t.require('the answer has the keys the test left in the area, and no other key of the test', keys.toSorted().join() === left.toSorted().join(),
        `the keys of the answer: ${list(keys)}`);

    t.expect(`${area}: get() after ${after} - the keys of the area: ${fact} (${ref})`, keys, named[fact]);

    return keys;
}

// R50.08-R50.10: the keys of a whole area after each action, with every name their order has
async function wholeArea(t, area) {
    const storage = browser.storage[area];
    const facts = ORDER_FACTS[area];

    t.watch([`storage.${area}.onChanged`]); // the area's own event: the other areas stay out of the log

    await t.step(`storage.${area}.remove([${list(NAME_KEYS)}]) - the scene: the keys are not there`, () => storage.remove(NAME_KEYS));

    await t.step(`storage.${area}.set, a key a write: ${list(NAME_KEYS)}`, async () => {
        for (const key of NAME_KEYS) {
            await storage.set({[key]: 1});
        }
    });

    const written = t.seen.map(change => change.key);

    t.require('every write came as an event', NAME_KEYS.every(key => written.includes(key)), `got the events of: ${list(written)}`);

    const afterWrites = await readNamedOrder(t, area, {
        after: 'a write of each key',
        fact: facts.afterWrites,
        named: {[WRITES_ORDER]: NAME_KEYS, ...byNames(NAME_KEYS)},
    });
    const [first] = afterWrites;

    await t.step(`storage.${area}.set({${first}: 2}) - one write of the key that is first in the answer`, () => storage.set({[first]: 2}));

    const afterOneKey = await readNamedOrder(t, area, {
        after: 'a write of the first key alone',
        fact: facts.afterWrite,
        named: afterWrite(afterWrites, [first]),
    });
    const two = [afterOneKey[3], afterOneKey[1]];

    await t.step(`storage.${area}.set({${two.map(key => `${key}: 3`).join(', ')}}) - one write of the fourth and the second key of the answer`, () => {
        return storage.set(Object.fromEntries(two.map(key => [key, 3])));
    });

    const afterTwoKeys = await readNamedOrder(t, area, {
        after: 'one write of two keys',
        fact: facts.afterWrite,
        named: afterWrite(afterOneKey, two),
    });
    const [removed] = afterTwoKeys;
    const others = without(afterTwoKeys, removed);

    await t.step(`storage.${area}.remove(${removed}) - the removal of the key that is first in the answer`, () => storage.remove(removed));

    const afterRemoval = await readNamedOrder(t, area, {
        after: 'the removal of the first key',
        fact: facts.afterRemoval,
        named: {
            [REMOVED_GAP_CLOSED]: others,
            [REMOVED_SWAPPED]: withLastInPlaceOf(afterTwoKeys, removed),
            ...byNames(others),
        },
    });

    await t.step(`storage.${area}.set({${removed}: 4}) - the removed key written again`, () => storage.set({[removed]: 4}));

    await readNamedOrder(t, area, {
        after: 'a write of the removed key',
        fact: facts.afterWriteBack,
        named: {
            [BACK_LAST]: [...afterRemoval, removed],
            [BACK_FIRST]: [removed, ...afterRemoval],
            ...byNames([...afterRemoval, removed]),
        },
    });
}

// what one removal of the list `removed` may make of the order `before`
function afterRemovalOfList(before, removed) {
    const others = removed.reduce((keys, key) => without(keys, key), before);

    return {
        [REMOVED_GAP_CLOSED]: others,
        [REMOVED_LIST_SWAPPED]: removed.reduce((keys, key) => withLastInPlaceOf(keys, key), before),
        [REMOVED_REVERSE_SWAPPED]: removed.toReversed().reduce((keys, key) => withLastInPlaceOf(keys, key), before),
        ...byNames(others),
    };
}

// R50.11: the keys of storage.sync after one removal of a list of keys, with every name their order has. The first
// list is not in the order of the area, the second one is
async function removalOfList(t) {
    const area = 'sync';
    const storage = browser.storage.sync;
    const ref = 'BEHAVIOR-STORAGE.md §17';

    t.watch(['storage.sync.onChanged']); // the area's own event: the other areas stay out of the log

    await t.step(`storage.sync.remove([${list(NAME_KEYS)}]) - the scene: the keys are not there`, () => storage.remove(NAME_KEYS));

    await t.step(`storage.sync.set, a key a write: ${list(NAME_KEYS)}`, async () => {
        for (const key of NAME_KEYS) {
            await storage.set({[key]: 1});
        }
    });

    const written = t.seen.map(change => change.key);

    t.require('every write came as an event', NAME_KEYS.every(key => written.includes(key)), `got the events of: ${list(written)}`);

    const afterWrites = await readNamedOrder(t, area, {
        after: 'a write of each key',
        fact: ORDER_FACTS.sync.afterWrites,
        named: {[WRITES_ORDER]: NAME_KEYS, ...byNames(NAME_KEYS)},
    });
    const thirdAndFirst = [afterWrites[2], afterWrites[0]];

    await t.step(`storage.sync.remove([${list(thirdAndFirst)}]) - one removal of the third and the first key of the answer`, () => storage.remove(thirdAndFirst));

    const afterFirstRemoval = await readNamedOrder(t, area, {
        after: 'one removal of the third and the first key',
        fact: REMOVED_LIST_SWAPPED,
        named: afterRemovalOfList(afterWrites, thirdAndFirst),
        ref,
    });
    const firstAndThird = [afterFirstRemoval[0], afterFirstRemoval[2]];

    await t.step(`storage.sync.remove([${list(firstAndThird)}]) - one removal of the first and the third key of the answer`, () => storage.remove(firstAndThird));

    await readNamedOrder(t, area, {
        after: 'one removal of the first and the third key',
        fact: REMOVED_LIST_SWAPPED,
        named: afterRemovalOfList(afterFirstRemoval, firstAndThird),
        ref,
    });
}

// R50.07: the value and the keys of the top level, with the orders they may come back in
const WRITTEN_ORDER = 'the order of the write, in every object';

const VALUE_ORDERS = {
    [WRITTEN_ORDER]: GROUPS,
    [`${ALPHABETICAL}, in every object`]: alphabetical(GROUPS),
};

const TOP_ORDERS = {
    [FIRST_WRITES]: [TOP_KEYS.m, TOP_KEYS.z, TOP_KEYS.a],
    [ALPHABETICAL]: [TOP_KEYS.a, TOP_KEYS.m, TOP_KEYS.z],
};

// what R50.07 expects of a read, before the restart and after it
function expectLocal(t, moment, value, topKeys) {
    t.expect(`${moment}: the value has the keys in ${WRITTEN_ORDER} (BEHAVIOR-STORAGE.md §11)`, nameOrder(value, VALUE_ORDERS), WRITTEN_ORDER);
    t.expect(`${moment}: get() gives the keys of the area by their names (§12)`, nameList(topKeys, TOP_ORDERS), ALPHABETICAL);
}

export const tests = [

{
    id: 'R50.01',
    title: 'storage.local: the order of the keys inside a stored value - as written, as the event of the write carries it, as get answers',
    run: t => inside(t, 'local'),
},

{
    id: 'R50.02',
    title: 'storage.local: the order of the keys of the top level - in the answer of get(), of get(list), of get(object of defaults), in the changes of one write and of one removal',
    run: t => topLevel(t, 'local'),
},

{
    id: 'R50.03',
    title: 'storage.session: the order of the keys inside a stored value',
    run: t => inside(t, 'session'),
},

{
    id: 'R50.04',
    title: 'storage.session: the order of the keys of the top level',
    run: t => topLevel(t, 'session'),
},

{
    id: 'R50.05',
    title: 'storage.sync: the order of the keys inside a stored value',
    run: t => inside(t, 'sync'),
},

{
    id: 'R50.06',
    title: 'storage.sync: the order of the keys of the top level',
    run: t => topLevel(t, 'sync'),
},

{
    id: 'R50.08',
    title: 'storage.local: the keys of a whole area whose names differ in case - in the answer of get() after a write of each, after a write of one key alone, of two keys, after a removal and after a write of the removed key',
    run: t => wholeArea(t, 'local'),
},

{
    id: 'R50.09',
    title: 'storage.session: the keys of a whole area after a write of one key alone, of two keys, after a removal and after a write of the removed key',
    run: t => wholeArea(t, 'session'),
},

{
    id: 'R50.10',
    title: 'storage.sync: the keys of a whole area after a write of one key alone, of two keys, after a removal and after a write of the removed key',
    run: t => wholeArea(t, 'sync'),
},

{
    id: 'R50.11',
    title: 'storage.sync: the keys of a whole area after one removal of a list of keys - a list that is not in the order of the area, then a list that is',
    run: removalOfList,
},

{
    id: 'R50.07',
    title: 'storage.local across a browser restart: the order of the keys inside a stored value and of the top level, read before the browser is closed and after it starts again; stops and asks for the restart',
    async run(t) {
        const storage = browser.storage.local;

        t.watch(['storage.local.onChanged']);

        await t.step(`storage.local.remove([${list([KEY, ...OWN_TOP_KEYS])}]) - the scene: the keys are not there`, () => storage.remove([KEY, ...OWN_TOP_KEYS]));

        await t.step(`storage.local.set({${KEY}: …}), then a key a write: ${list(TOP_ORDERS[FIRST_WRITES])}`, async () => {
            t.record('written', keysByPath(GROUPS, KEY).join('; '));

            await storage.set({[KEY]: GROUPS});

            for (const key of TOP_ORDERS[FIRST_WRITES]) {
                await storage.set({[key]: 1});
            }
        });

        const written = t.seen.map(change => change.key);

        t.require('every write came as an event', [KEY, ...OWN_TOP_KEYS].every(key => written.includes(key)), `got the events of: ${list(written)}`);
        t.stopWatching();

        const value = await readValue(t, 'local', ' - before the restart');
        const topKeys = await readTopKeys(t, 'local', ' - before the restart');

        expectLocal(t, 'before the restart', value, topKeys);

        // the checkpoint keeps it for the comparison after the restart
        t.data.beforeRestart = {value: orderOf(value), topKeys};

        await t.restart();
    },
    async afterRestart(t) {
        const value = await readValue(t, 'local', ' - after the restart');
        const topKeys = await readTopKeys(t, 'local', ' - after the restart');

        t.require('the keys of the test are there after the restart', value !== undefined && topKeys.length === OWN_TOP_KEYS.length,
            `the value: ${value === undefined ? 'absent' : 'there'}; the keys of the top level: ${list(topKeys)}`);

        const {beforeRestart} = t.data;

        expectLocal(t, 'after the restart', value, topKeys);

        t.expect('the value came back with the keys in the order it had before the restart (§11)', orderOf(value), beforeRestart.value);
        t.expect('get() gives the keys of the area in the order it gave them before the restart (§12)', topKeys, beforeRestart.topKeys);
    },
},

];
