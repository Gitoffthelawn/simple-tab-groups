# Tasks

Common for the groups:

- The groups are added as the bugs of the list of `proposal.md` are worked out. While the list has ones not worked out, the
  change is not archived.
- The test of a scenario is named by the name of the scenario, a scenario with a table has a test per row: `<scenario>:
  <the first cell>`. The `describe` block is named by the name of the requirement.
- By the end of each group `npm run test` is green, but for the tests written ahead: such a test is red until the code of
  its group, and this is not a breakage. There are no such tests now.
- The records of the bugs lie in `proposal.md`, the section Bugs, and their state in the table of the section Why.

## 1. A fact of the browser: the colors and icons of containers

- [x] 1.1 A new round [round-52.js](/test-addon/tests/round-52.js): what `getSupportedColors` and `getSupportedIcons`
  answer; `create` with an icon and with a color that the answers do not have; `create` with the first color and the first
  icon of the answers; with what color a container created with `toolbar` and with `turquoise` comes back. The round removes
  the containers it created. The round is entered into [test-addon/README.md](/test-addon/README.md) and
  [constants.js](/test-addon/constants.js). Check: the round is seen in the list of the rounds of the test add-on.
- [x] 1.2 (manual) The developer runs the round in the browser and hands over the report. Check: the report is there.
- [x] 1.3 A new fact in [BEHAVIOR-CREATE-TABS.md](/docs/BEHAVIOR-CREATE-TABS.md) by the report, the expectations in the
  round. Check: the expectations of the round and the text of the fact match.

- The user's check: `T.start('round-52')` in the console of `test-addon` — all the checks meet the expectations.

## 2. A container the browser cannot show (No. 86)

Decisions 1–4 of `design.md`.

- [x] 2.1 The stub: [browser-stub.js](/browser-stub/browser-stub.js) answers `getSupportedColors` and
  `getSupportedIcons` with its lists of colors and icons; the tests in
  [browser-stub.test.js](/browser-stub/browser-stub.test.js), the spec `test-browser`: the block "The containers take the
  colors and the icons the browser tells", three scenarios, for the two with a table a test per row; the row of the table in
  [browser-stub/README.md](/browser-stub/README.md) goes from "not modeled" to the modeled ones. Check:
  `node --test browser-stub/browser-stub.test.js`.
- [x] 2.2 Tests:
  - [containers.test.js](/addon/test/containers.test.js), the spec `containers`: the block "A container of foreign data
    takes a color and an icon the browser has", a test per row of the table;
  - [addon-data.test.js](/addon/test/addon-data.test.js), the spec `addon-data`: the block "A restore takes a container of
    another version of the browser" — "A restore with the clearing" and "The same backup is restored twice";
  - [cloud-sync.test.js](/addon/test/cloud-sync.test.js), the spec `cloud-sync`: the block "The cloud takes the color and
    the icon the device gave a container", three scenarios.

  Check: before the code the tests are red, but for the row with a known color and icon.
- [x] 2.3 Code:
  - [containers.js](/addon/src/js/containers.js): [load](/addon/src/js/containers.js#L87) reads the colors and icons of the
    browser into the shared state of the module; a new `toSupportedLook`; it is called by
    [findExistOrCreateSimilar](/addon/src/js/containers.js#L230) before the comparison;
  - [cloud.js](/addon/src/js/sync/cloud/cloud.js): [mapContainers](/addon/src/js/sync/cloud/cloud.js#L1239) gets `changes`,
    replaces the descriptions of the containers of the gist before the common names and marks the gist as changed when a
    description has become another one.

  Check: the tests of task 2.2 are green, `npm run test`.
- [x] 2.4 Docs: [DESIGN-GROUPS.md](/docs/DESIGN-GROUPS.md) §7 — a restore looks for and creates a container with a color and
  an icon the browser has; [DESIGN-CLOUD-UPLOAD.md](/docs/DESIGN-CLOUD-UPLOAD.md) §7, the step about the common names of
  containers — the replacement and the upload of the gist, §5 — the passage of the tabs into a new container on a device with
  a new browser. Check: the docs have no names of local variables and no line numbers.

- The user's check:
  - `npm run test` — all the tests are green;
  - in a backup file change the `icon` of a container to `no-such-icon` and restore it with the clearing — the groups are in
    place, the container is created with the first icon of the browser;
  - restore the same file once more — there is no second container;
  - in the gist change the `icon` of a container to `no-such-icon` and run a sync — the sync passes, in the gist the container
    has the first icon of the browser; the next sync does not upload the gist.

## 3. The former names of colors in a backup (No. 53)

Decision 5 of `design.md`.

- [x] 3.1 Tests in [addon-data.test.js](/addon/test/addon-data.test.js), the spec `addon-data`: the block "A migration gives
  the colors of containers their current names" — "A container of a former color", a test per row, "A container of a former
  color the profile has not" and "A description without a color". Check: before the code the rows `toolbar` and `turquoise`
  and the scenario about the creation are red.
- [x] 3.2 Code: the entry "6" in [migrations-main.js](/addon/src/js/migrations-main.js#L56) turns the former names of colors
  in `containers` into the current ones. Check: the tests of task 3.1 are green, `npm run test`.
- [x] 3.3 Doc: [DESIGN-DATA.md](/docs/DESIGN-DATA.md) §4, the paragraph about the entry "6" — the conversion of the names of
  colors and why only a backup needs it. Check: the doc has no names of local variables and no line numbers.

- The user's check:
  - `npm run test` — all the tests are green;
  - take a backup of 5.x, give a container `"color": "turquoise"` and restore it twice — there is one container, its color is
    `cyan`.

## 4. Another container with the same id (No. 80)

Decision 6 of `design.md`.

- [x] 4.1 Tests in [addon-data.test.js](/addon/test/addon-data.test.js), the spec `addon-data`: the block "A restore does not
  take a container by its id", three scenarios, for the first one a test per row of the table. Check: before the code all are
  red.
- [x] 4.2 Code: [findExistOrCreateSimilar](/addon/src/js/containers.js#L260) in
  [containers.js](/addon/src/js/containers.js) checks the id in the browser only when there is no description. Check: the
  tests of task 4.1 are green, `npm run test`.
- [x] 4.3 Doc: [DESIGN-GROUPS.md](/docs/DESIGN-GROUPS.md) §7 — a container of a backup is looked for by its name, color and
  icon, and why not by its id. Check: the doc has no names of local variables and no line numbers.

- The user's check:
  - `npm run test` — all the tests are green;
  - save a backup with a group in a container, in the file change the name of this container in `containers` to `Other`,
    leave the id alone, and restore without the clearing — the container `Other` is created, the restored group and its tabs
    are in it, the former container is in place;
  - restore the same file once more — there is no second container `Other`.

## 5. No. 86: one order of the choice of a container, the gist is not rewritten

Decisions 2–4 of `design.md`. The group changes what group 2 did: the replacement by the first of the list with no check of
whether it is taken, and the writing of the look into the gist. The memory of the sync and the step "the only own container"
were made in this group and removed after the review: they are not in the code.

- [x] 5.1 Tests:
  - [containers.test.js](/addon/test/containers.test.js), the spec `containers`: the block "Foreign data names a container
    of the browser by its description", five scenarios, a test per row of the tables;
  - [addon-data.test.js](/addon/test/addon-data.test.js), the spec `addon-data`: "A backup of two such containers is
    restored twice";
  - [cloud-sync.test.js](/addon/test/cloud-sync.test.js), the spec `cloud-sync`: the block "The cloud keeps the description
    of a container", five scenarios.

  Check: `node --test addon/test/containers.test.js addon/test/addon-data.test.js addon/test/cloud-sync.test.js` on the
  code of task 5.2 — green.
- [x] 5.2 Code:
  - [containers.js](/addon/src/js/containers.js): [toSupportedLook](/addon/src/js/containers.js#L272) gets the description
    of a container and all the descriptions of the same data and gives the name, the color and the icon it will have in this
    browser, in two steps; [getLookKey](/addon/src/js/containers.js#L250) makes one string of the name, the color and the
    icon. [findExistOrCreateSimilar](/addon/src/js/containers.js#L311) stays as it was, with the edit of group 4;
  - [background.js](/addon/src/background.js): [restoreBackup](/addon/src/background.js#L1252) hands
    `findExistOrCreateSimilar` the answer of `toSupportedLook`;
  - [cloud.js](/addon/src/js/sync/cloud/cloud.js): [mapContainers](/addon/src/js/sync/cloud/cloud.js#L1240) compares the
    containers of the gist by the answer of `toSupportedLook` and does not change the gist;
    [syncContainers](/addon/src/js/sync/cloud/cloud.js#L1190) creates a container by this answer and leaves its description
    in the gist. The common names of the merge are built by `getLookKey`.

  Check: the tests of task 5.1 are green, `npm run test`.
- [x] 5.3 Docs: [DESIGN-GROUPS.md](/docs/DESIGN-GROUPS.md) — a new §10, the order of the choice with examples, and §7 with a
  link to it; [DESIGN-CLOUD-UPLOAD.md](/docs/DESIGN-CLOUD-UPLOAD.md) — §7, "The containers of two browsers" with examples
  with `icon160` and `icon161` and the step about the common names, §5 — the price of the decision by looks. Check: the docs
  have no names of local variables and no line numbers.

- The user's check:
  - `npm run test` — all the tests are green;
  - in the gist change the `icon` of a container to `no-such-icon` and run a sync — the sync passes, a container with the
    same name and the first icon of the browser is created, the tabs are in it, in the gist the container still has
    `no-such-icon`, the next sync does not upload the gist;
  - in a backup file change the `icon` of a container to `no-such-icon` and restore it twice — the profile has one such
    container, with the first icon of the browser.

## 6. No. 80: an id of the profile is not read as an id of the backup

Decision 6 of `design.md`, the paragraph about the order of the steps of the restore.

- [x] 6.1 Tests in [addon-data.test.js](/addon/test/addon-data.test.js), the spec `addon-data`, the block "A restore does
  not take a container by its id": "The default group of the profile names a container by an id of the backup" and "A
  restored group takes a container from the default group of the profile". Check: before the code both are red.
- [x] 6.2 Code: [restoreBackup](/addon/src/background.js#L1252) converts the ids of the containers in the data of the backup
  right after the change of the title of the temporary container: before the default group and the restored groups get the
  keys of the local default group. Check: the tests of task 6.1 are green, `npm run test`.
- [x] 6.3 Docs: [DESIGN-GROUPS.md](/docs/DESIGN-GROUPS.md) §7 and [DESIGN-DATA.md](/docs/DESIGN-DATA.md) §6 — the pass over
  the containers goes over the data of the backup, before the values of this profile. Check: the docs have no names of local
  variables and no line numbers.

- The user's check:
  - `npm run test` — all the tests are green;
  - (manual) in the settings of the default group choose a container for new tabs and save a backup. In the file remove
    `newTabContainer` from `defaultGroupProps`, and in `containers` change the name of this container to `Other`, leave the
    id alone. Restore without the clearing, with only the settings left ticked — the default group opens tabs in the former
    container, there is no container `Other`.

## 7. A container without a description in a backup (No. 82)

Decision 7 of `design.md`.

- [x] 7.1 Tests in [addon-data.test.js](/addon/test/addon-data.test.js), the spec `addon-data`: the block "A migration
  describes every container a backup names", six scenarios, for the first one a test per row of the table; the scenarios "A
  pinned tab of a container the backup does not describe" and "A backup that does not describe a container, restored twice"
  go through the migration of a file of version `5.3.1`. Check: before the code all are red but "The temporary container and
  no container" and "The data of the storage".
- [x] 7.2 Code: the entry "6" in [migrations-main.js](/addon/src/js/migrations-main.js#L56) — the block `fill unknown` after
  the block of the names of colors: a description for every container the file names and does not describe. Check: the tests
  of task 7.1 are green, `npm run test`.
- [x] 7.3 Docs: [DESIGN-DATA.md](/docs/DESIGN-DATA.md) §4, the paragraph about the entry "6", and
  [DESIGN-GROUPS.md](/docs/DESIGN-GROUPS.md) §7 — a file that went through the migration has no container without a
  description. Check: the docs have no names of local variables and no line numbers.

- The user's check:
  - `npm run test` — all the tests are green;
  - (manual) take a backup of version 5.x with a pinned tab in a container that `containers` of the file does not have, and
    restore it twice without the clearing — the profile has one container with the id for a name, gray, with the fingerprint
    icon, and one such pinned tab in it; the container of the profile under the same id is not touched.

## 8. The comparison of a saved tab with an open one (No. 84)

Decision 8 of `design.md`.

- [x] 8.1 Tests in [addon-data.test.js](/addon/test/addon-data.test.js), the spec `addon-data`: the block "A restore takes
  the open tab a saved tab names", two scenarios, for the first one a test per row of the table. Check: on the code before
  task 8.2 the rows of the temporary and of the removed container are red (the probe
  `sandbox/container-bugs/review-82/no-identity.test.js`, the scenes E and F).
- [x] 8.2 Code: a new `getCookieStoreIdForCompare` in [tabs.js](/addon/src/js/tabs.js);
  [reconcile](/addon/src/js/tabs.js#L2249) compares by the address and by it and assigns a container only to a tab being
  created; [restoreBackup](/addon/src/background.js#L1252) calls it for the pinned tabs instead of a function of its own.
  Check: the tests of task 8.1 are green, `npm run test`.
- [x] 8.3 Doc: [DESIGN-GROUPS.md](/docs/DESIGN-GROUPS.md) §7 and §9 — the rule of the comparison and
  `Tabs.getCookieStoreIdForCompare`. Check: the doc has no names of local variables and no line numbers.

- The user's check:
  - `npm run test` — all the tests are green;
  - (manual) open a tab in a temporary container in a group, save a backup and restore it with the clearing — there is one
    tab, the very same one, there is no second one in a temporary container.

## 9. A restore without the step for containers without a description

Decision 7 of `design.md`, the paragraph about the step of `restoreBackup`.

- [x] 9.1 Tests: five tests "a restored backup does not describe the container…" leave
  [addon-data.test.js](/addon/test/addon-data.test.js): they hand the restore data without a version and without a
  description, past the migration. Check: the five paired tests "the start finds the container gone…" are green.
- [x] 9.2 Code: the pass of `Groups.replaceGoneContainers` over the restored groups is removed from
  [restoreBackup](/addon/src/background.js#L1252). Check: `npm run test`.
- [x] 9.3 Doc: [DESIGN-GROUPS.md](/docs/DESIGN-GROUPS.md) §7 and §8 — a restore is no longer a place where a container is
  found without a description; data edited by hand is not mended. Check: the doc has no names of local variables and no line
  numbers.

- The user's check: `npm run test` — all the tests are green.

## 10. The temporary containers after the clearing of the add-on (No. 62)

Decision 9 of `design.md`.

- [x] 10.1 Tests in [containers.test.js](/addon/test/containers.test.js), the spec `containers`: the block "The clearing of
  the add-on keeps the temporary containers temporary", the scenario "The add-on is cleared", a test per row of the table.
  Check: before the code the two rows with the title of a new install are red, the row with the title of the backup is green.
- [x] 10.2 Code: [clearAddon](/addon/src/background.js#L1411) renames the temporary containers to the title of a new install
  before it wipes the storage. Check: the tests of task 10.1 are green, `npm run test`.
- [x] 10.3 Docs: [DESIGN-SETTINGS.md](/docs/DESIGN-SETTINGS.md) §6, the paragraph about `temporaryContainerTitle`, and
  [DESIGN-DATA.md](/docs/DESIGN-DATA.md) §6, the restore with the clearing. Check: the docs have no names of local variables
  and no line numbers.

- The user's check:
  - `npm run test` — all the tests are green;
  - (manual) set the title of the temporary container to `Tmp`, open a tab in a temporary container and clear the add-on on
    the options page — the container is named by the title of a new install with its number, the lists of containers of the
    add-on do not have it, and after the tab is closed and the add-on restarted it is removed.

## 11. The comparison of tabs: the container as the backup names it

Decision 8 of `design.md`. The group changes what group 8 did: the comparison by the container the tab would open in by the
settings of the group.

- [x] 11.1 Tests in [addon-data.test.js](/addon/test/addon-data.test.js), the spec `addon-data`, the block "A restore takes
  the open tab a saved tab names": "A tab the group keeps out of the reopening" and "One address is open in two groups".
  Check: before the code both are red.
- [x] 11.2 Code: [getCookieStoreIdForCompare](/addon/src/js/tabs.js#L2094) gives a container the browser has as it is, and
  asks the rule of the group only for a container that is gone. Check: the tests of task 11.1 are green, `npm run test`.
- [x] 11.3 Doc: [DESIGN-GROUPS.md](/docs/DESIGN-GROUPS.md) §7 and §9. Check: the doc has no names of local variables and no
  line numbers.

- The user's check:
  - `npm run test` — all the tests are green;
  - (manual) give a group a container, turn the reopening on and exclude "no container" from it; open a tab without a
    container in the group, save a backup and restore it with the clearing — there is one tab.

## 12. The list of containers was not read at the start (No. 101)

Decision 10 of `design.md`.

- [x] 12.1 Tests in [containers.test.js](/addon/test/containers.test.js), the spec `containers`: the block "The add-on waits
  for the containers of the browser", two scenarios. The refusal of the browser is a replacement of
  `contextualIdentities.query`, `getSupportedColors` and `getSupportedIcons` of the background before it loads. Check:
  before the code both are red.
- [x] 12.2 Code: [loadContainers](/addon/src/js/containers.js#L102) and [loadSupported](/addon/src/js/containers.js#L117) in
  [containers.js](/addon/src/js/containers.js) after a refusal of the browser write a `warn`, wait 50 ms and read again, as
  [load](/addon/src/js/extensions.js#L78) does. Check: the tests of task 12.1 are green, `npm run test`.
- [x] 12.3 Docs: [DESIGN-GROUPS.md](/docs/DESIGN-GROUPS.md) §8 — the add-on does not work with a list of containers that is
  not read, and "the list was not read" leaves the reasons not to remove a saved tab;
  [DESIGN-MODULES.md](/docs/DESIGN-MODULES.md) §2 — the state of `containers.js` is loaded with repeats. Check: the docs
  have no names of local variables and no line numbers.

- The user's check: `npm run test` — all the tests are green. A refusal of the browser cannot be caused by hand.

## 13. The container of a group is renamed into a temporary one (No. 96)

Decision 11 of `design.md`.

- [x] 13.1 Tests in [containers.test.js](/addon/test/containers.test.js), the spec `containers`: the block "A container that
  becomes a temporary one leaves the groups", three scenarios. Check: before the code all are red.
- [x] 13.2 Code: [replaceGoneContainers](/addon/src/js/groups.js#L1171) takes a container that became a temporary one as a
  removed one: a key of a group loses it, a saved tab gets `temporary-container`, the record `temporary-container` itself
  stays. Check: the tests of task 13.1 are green, `npm run test`.
- [x] 13.3 Doc: [DESIGN-GROUPS.md](/docs/DESIGN-GROUPS.md) §8 — a container that became a temporary one leaves the keys of
  the groups. Check: the doc has no names of local variables and no line numbers.

- The user's check:
  - `npm run test` — all the tests are green;
  - (manual) give a group a container for new tabs and the catching by it, then in the settings of Firefox rename this
    container to the title of the temporary container and its number — the settings of the group have no container, the
    catching by it is off, the button of the add-on has the name of the group without a container, a new tab of the group
    opens without a container.

## 14. A tab created in a group without its settings (No. 97)

Decision 12 of `design.md`.

- [x] 14.1 Tests:
  - [containers.test.js](/addon/test/containers.test.js), the spec `containers`: the block "A tab created in a group gets
    its container by the settings of the group", the scenario "The tab that stands in for the tabs of a group";
  - [cloud-sync.test.js](/addon/test/cloud-sync.test.js), the spec `cloud-sync`: the block "A tab from the cloud opens by
    the settings of its group", three scenarios.

  Check: before the code all four are red.
- [x] 14.2 Code:
  - [createTempActiveTab](/addon/src/js/tabs.js#L1185) reads the group of the window and puts its settings into the
    stand-in tab;
  - the sync in [cloud.js](/addon/src/js/sync/cloud/cloud.js) gives the new tabs of a group its settings
    (`Tabs.assignGroupKeysForNew`).

  Check: the tests of task 14.1 are green, `npm run test`.
- [x] 14.3 Docs: [DESIGN-GROUPS.md](/docs/DESIGN-GROUPS.md) §9 — the settings of the group are passed by everyone who creates
  a tab in the group; [DESIGN-CLOUD-UPLOAD.md](/docs/DESIGN-CLOUD-UPLOAD.md) §7 — the sync creates tabs by the settings of
  the group. Check: the docs have no names of local variables and no line numbers.
- [x] 14.4 Code: the description of the call of `Tabs.create` in the notification of a conflict of containers
  ([background.js](/addon/src/background.js)) carries the settings of the group instead of `groupId` alone; the same place
  is added to [DESIGN-GROUPS.md](/docs/DESIGN-GROUPS.md) §9. There is no test: the stub does not model a request of another
  extension. Check: `npm run test`.

- The user's check:
  - `npm run test` — all the tests are green;
  - (manual) give a group a container for new tabs, load it into a window and move its only tab to another group — the empty
    tab that appeared in the window is in the container of the group at once and is not reopened at the first navigation.

## 15. The conflict page with the temporary container of a group (No. 98)

Decision 13 of `design.md`. There is no test on the stub: the page works with the DOM.

- [x] 15.1 Code: [open-in-container.js](/addon/src/help/open-in-container.js) imports
  [containers.js](/addon/src/js/containers.js); `getContainer` takes a container of the module; `openTab` counts its own
  temporary container as the record `temporary-container` and loads the address in its own tab. Check: `npx eslint` on the
  file, `npm run test`.
- [x] 15.2 Doc: [DESIGN-GROUPS.md](/docs/DESIGN-GROUPS.md) §9 — the conflict page and the temporary container. Check: the doc
  has no names of local variables and no line numbers.

- The user's check:
  - `npm run test` — all the tests are green;
  - (manual) the scenario "The group opens its new tabs in a temporary container" of the spec `containers`: set a group to
    "open in a temporary container"; with an extension that opens an address in its own container (for example Firefox
    Multi-Account Containers with a rule for a site) open this address in the group twice within 10 seconds — on the page of
    the add-on the container is named by the title of the settings and has its icon, the button of the temporary container
    loads the address in the same tab, there is no window with an error.

## 16. "Exclude the container" on the conflict page (No. 99)

Decision 14 of `design.md`. There is no test on the stub: the page works with the DOM.

- [x] 16.1 Code: [open-in-container.js](/addon/src/help/open-in-container.js) shows the box of the exclusion only for a group
  with the option on and keeps the button of the other container active only with this box ticked; the common class `hidden`
  in [style.css](/addon/src/help/style.css) hides the line with the box too. Check: `npx eslint` on the file,
  `npm run test`.
- [x] 16.2 Doc: [DESIGN-GROUPS.md](/docs/DESIGN-GROUPS.md) §9 — what the conflict page offers. Check: the doc has no names of
  local variables and no line numbers.
- [x] 16.3 Code, doc and spec: [open-in-container.js](/addon/src/help/open-in-container.js) shows the box and the buttons by
  the group read at every check (`offerExclusion`), not once at the opening; [DESIGN-GROUPS.md](/docs/DESIGN-GROUPS.md) §9;
  into the spec `containers` — the manual scenario "The option of the group changes while the page is open". Check:
  `npx eslint` on the file, `npm run test`.

- The user's check:
  - `npm run test` — all the tests are green;
  - (manual) the conflict page is open for a group with the option "change the container if it is another one" off; turn the
    option on in the settings of the group and come back to the page — the box "Exclude…" has appeared; turn it off and come
    back — there is no box, the button of the other container is gray;
  - (manual) the two scenarios of the requirement "The conflict page offers only what the settings of the group allow" of the
    spec `containers`: give a group a container; with an extension that opens an address without a container open it in the
    group twice within 10 seconds. With the option "change the container if it is another one" off the page has no box
    "Exclude…", the button of the other container is gray. With it on the box is there, the button of the other container
    comes alive only with it; with the box ticked the address opens without a container and stays there, in the settings of
    the group "No container" stands among the excluded ones.

## 17. The new look of a container in a plugin and on the open pages (No. 100)

Decision 15 of `design.md`. There is no test of the plugin: the tests of the plugins are a separate work.

- [x] 17.1 Tests in [containers.test.js](/addon/test/containers.test.js), the spec `containers`: the block "A new look of a
  container reaches whoever shows it", the scenarios "The container of a group gets another color" and "The title of the
  temporary container of a group changes". Check: `node --test addon/test/containers.test.js`.
- [x] 17.2 Code:
  - [groups.js](/addon/src/js/groups.js): at any change of the look of a container and at a change of the title of the
    temporary one, for every group with this container the event `updated` is told and the button and the menu are redrawn —
    a new `updateContainerLook`, the cleaning of removed containers calls it too;
  - [tab-groups.mixin.js](/addon/src/js/mixins/tab-groups.mixin.js): `onChangedContainers` updates the container of the tabs
    without a group and of the tabs of the archives too.

  Check: the tests of task 17.1 are green, `npm run test`.
- [x] 17.3 Doc: [DESIGN-GROUPS.md](/docs/DESIGN-GROUPS.md) §8 — the new look of a container as a change of its groups. Check:
  the doc has no names of local variables and no line numbers.

- The user's check:
  - `npm run test` — all the tests are green;
  - (manual) open the manager with a tab of a container in a group, in an archived group and without a group; in the settings
    of Firefox rename and recolor this container — all three tabs have the new name and color at once;
  - (manual) with the plugin "Create new tab": the group of the window has a container; rename and recolor it — the button of
    the plugin has the new name and color without a switch of the group.

## 18. Two equal containers in a sync (No. 102)

Decision 16 of `design.md`.

- [x] 18.1 A test in [cloud-sync.test.js](/addon/test/cloud-sync.test.js), the spec `cloud-sync`: the block "A sync names the
  first of the containers of one look", the scenario "Two containers of the device look the same". Check: before the code it
  is red, the group names the second container.
- [x] 18.2 Code: in [cloud.js](/addon/src/js/sync/cloud/cloud.js) both reverse maps of containers are built by a new
  `getUnMap`: a label gets the first id. Check: the test of task 18.1 is green, `npm run test`.
- [x] 18.3 Docs: [DESIGN-GROUPS.md](/docs/DESIGN-GROUPS.md) §10 — both the restore and the sync take the first one, and what
  "the first" means; [DESIGN-CLOUD-UPLOAD.md](/docs/DESIGN-CLOUD-UPLOAD.md) §7 — the equal containers of a device in a sync.
  Check: the docs have no names of local variables and no line numbers.

- The user's check:
  - `npm run test` — all the tests are green;
  - (manual) make two containers with one name, color and icon, give a group the first of them; on another device change this
    group and run a sync here — the group opens its tabs in the first one still.

## 19. The limit of the wait for the answer of the browser (No. 101)

Decision 10 of `design.md`, the paragraph about the 600 attempts. The group changes what group 12 did: a wait without a
limit.

- [x] 19.1 A test in [containers.test.js](/addon/test/containers.test.js), the spec `containers`, the block "The add-on waits
  for the containers of the browser": the scenario "The browser does not tell its containers for 30 seconds". Check:
  `node --test addon/test/containers.test.js`.
- [x] 19.2 Code: `loadContainers` and `loadSupported` in [containers.js](/addon/src/js/containers.js) and `load` in
  [extensions.js](/addon/src/js/extensions.js) make 600 attempts 50 ms apart and after the last one throw an error. Check:
  the test of task 19.1 is green, `npm run test`.
- [x] 19.3 Docs: [DESIGN-GROUPS.md](/docs/DESIGN-GROUPS.md) §8 and [DESIGN-MODULES.md](/docs/DESIGN-MODULES.md) §2 — the 30
  seconds and what happens without an answer. Check: the docs have no names of local variables and no line numbers.
- [x] 19.4 Code and test: the three reads write the last refusal as an `error` and throw it, without a `warn` record; the test
  of task 19.1 checks that the saved errors hold the answer of the browser. Check:
  `node --test addon/test/containers.test.js`.

- The user's check: `npm run test` — all the tests are green.

## 20. A tab from the cloud in the container the cloud names (No. 104)

Decision 12 of `design.md`, the paragraph about the sync. The group changes what group 14 did in the sync: the creation of a
tab by the settings of the group.

- [x] 20.1 A test in [cloud-sync.test.js](/addon/test/cloud-sync.test.js), the spec `cloud-sync`: the block "A tab from the
  cloud opens in the container the cloud names", the scenario "A tab of the cloud without a container, in a group with a
  container". The three tests of the block "A tab from the cloud opens by the settings of its group" leave together with the
  requirement. Check: `node --test addon/test/cloud-sync.test.js`.
- [x] 20.2 Code: the sync in [cloud.js](/addon/src/js/sync/cloud/cloud.js) gives a new tab only `groupId`. Check: the test of
  task 20.1 is green, `npm run test`; the probe `sandbox/agents-2/two-devices.test.js` — one tab per device, no uploads.
- [x] 20.3 Docs: [DESIGN-GROUPS.md](/docs/DESIGN-GROUPS.md) §9 — the sync as the exception;
  [DESIGN-CLOUD-UPLOAD.md](/docs/DESIGN-CLOUD-UPLOAD.md) §7 — a tab is created in the container of the cloud and why. Check:
  the docs have no names of local variables and no line numbers.

- The user's check: `npm run test` — all the tests are green.

## 21. The conflict page without the module of containers (No. 105)

Decision 13 of `design.md`. The group changes what group 15 did: the module of containers on the page. There is no test on
the stub: the page works with the DOM.

- [x] 21.1 Code: [open-in-container.js](/addon/src/help/open-in-container.js) does not import the module of containers;
  `getContainer` again asks the browser for a container of the browser; `openTab` loads the address in its own tab also when
  the target is the record `temporary-container`. Check: `npx eslint` on the file, `npm run test`.
- [x] 21.2 Doc: [DESIGN-GROUPS.md](/docs/DESIGN-GROUPS.md) §9 — the conflict page does not use the module of containers and
  why. Check: the doc has no names of local variables and no line numbers.

- The user's check:
  - `npm run test` — all the tests are green;
  - (manual) the scenario "The group opens its new tabs in a temporary container" of the spec `containers`: as in group 15,
    the button of the temporary container loads the address in the same tab, there is no window with an error;
  - (manual) the scenario "A container is removed while the page is open": the conflict page is open for a group with a
    container; remove the other container in the settings of Firefox and come back to the page — the address opens by itself
    in the container of the group.

## 22. The open dialog of a group and a removed container (No. 106)

Decision 17 of `design.md`. There is no test on the stub: the dialog is a Vue component.

- [x] 22.1 Code: [edit-group.vue](/addon/src/components/edit-group.vue) at a change of the containers cleans its copy of the
  group by the function [replaceGoneContainers](/addon/src/js/groups.js#L1167). Check: `npx eslint` on the file,
  `npm run test`.
- [x] 22.2 Doc: [DESIGN-GROUPS.md](/docs/DESIGN-GROUPS.md) §8 — the copy of the group in the open dialog goes through the same
  cleaning. Check: the doc has no names of local variables and no line numbers.
- [x] 22.3 Code: [edit-group.vue](/addon/src/components/edit-group.vue) cleans by the same function also the snapshot it
  compares the copy with; the exclusion of the container of the group is taken off by `onNewTabContainerChanged` at a choice
  in the list, the watcher is removed. Check: `npx eslint` on the file, `npm run test`, the probe
  `sandbox/review-container-bugs/dialog-snapshot.test.js`.
- [x] 22.4 Doc and spec: [DESIGN-GROUPS.md](/docs/DESIGN-GROUPS.md) §8 — the copy and the snapshot are cleaned, and what for;
  into the spec `containers` — the manual scenario "A key the user did not change keeps what the group got meanwhile".
  Check: `openspec validate container-bugs --type change --strict`.

- The user's check:
  - `npm run test` — all the tests are green;
  - (manual) give the default group a container and open its dialog on the options page; remove this container in the settings
    of Firefox and come back — the field of the container has "No container"; change the title and save; create a group — it
    has no container, the field in its settings is not empty;
  - (manual) give a group the container `Work` and open its dialog in the manager; remove `Work` in the settings of Firefox;
    in the popup open the dialog of the same group, choose the container `Shop` and save; in the manager change the title and
    save — the group has the new title and the container `Shop`.

## 23. The default group is saved by the changed keys

Decision 18 of `design.md`.

- [x] 23.1 Tests in [settings.test.js](/addon/test/settings.test.js), the spec `settings`: the block "The default group is
  saved by the keys the user changed", three scenarios. Check: before the code all are red.
- [x] 23.2 Code:
  - [groups.js](/addon/src/js/groups.js): a new `updateDefault` in a turn of the queue of groups and `removeCleanGroupProps`;
    the latter is called by [replaceGoneContainersInDefaultGroup](/addon/src/js/groups.js#L1228) too;
  - [default-group.mixin.js](/addon/src/js/mixins/default-group.mixin.js): `saveDefaultGroup` asks the background;
  - [edit-group.vue](/addon/src/components/edit-group.vue): the default group is compared with the snapshot of the opening.

  Check: the tests of task 23.1 are green, `npm run test`.
- [x] 23.3 Doc: [DESIGN-SETTINGS.md](/docs/DESIGN-SETTINGS.md) §6 — how the default group is saved and why in the queue of
  groups; §8 — the dialog of the default group does not write the setting from the page. Check: the doc has no names of local
  variables and no line numbers.
- [x] 23.4 Code, doc and spec: [edit-group.vue](/addon/src/components/edit-group.vue) does not replace `exportToBookmarks` in
  the copy by the permission; the box is shown by `isExportToBookmarks`, the key is changed by `setExportToBookmarks`.
  [DESIGN-GROUPS.md](/docs/DESIGN-GROUPS.md) §8 — the dialog does not change the copy by itself; into the spec `settings` —
  the manual scenario "A save without an edit writes nothing". Check: `npx eslint` on the file, `npm run test`.

- The user's check:
  - `npm run test` — all the tests are green;
  - (manual) without the permission for bookmarks open the dialog of the default group and save with nothing changed; in the
    console of the add-on `await browser.storage.local.get('defaultGroupProps')` — there is no key `exportToBookmarks`;
  - (manual) open the dialog of the default group, change the title and save; open it again — the title is new, the other
    fields are as they were;
  - (manual) the scenario "A group the default group names is removed while its dialog is open" of the spec `settings`:
    choose for the default group a group for the tabs no rule caught; open the dialog of the default group, remove that group
    in the popup, change the title in the dialog and save; open the dialog again — the title is new, the field of the group
    is empty.

## 24. A save of a group without dead references

Decision 19 of `design.md`.

- [x] 24.1 Tests:
  - [addon-data.test.js](/addon/test/addon-data.test.js), the spec `addon-data`: the block "A group names only a group there
    is", four scenarios, for the two with a table a test per row;
  - [containers.test.js](/addon/test/containers.test.js), the spec `containers`: the block "An open dialog of a group follows
    the containers", the scenario "A save names a container that is gone", a test per row.

  Check: before the code the saves with a dead reference and the default group at a restore are red; green are "A save names a
  group there is", "A restore names a group it brings" and the row of the restored group.
- [x] 24.2 Code:
  - [groups.js](/addon/src/js/groups.js): new `replaceGoneGroups` and `replaceGoneGroupsInDefaultGroup`;
    [update](/addon/src/js/groups.js#L767) and [updateDefault](/addon/src/js/groups.js#L837) clean what they write of
    containers and groups that are gone;
  - [background.js](/addon/src/background.js): [restoreBackup](/addon/src/background.js#L1252) calls `replaceGoneGroups`
    instead of a loop of its own and cleans the restored default group the same way.

  Check: the tests of task 24.1 are green, `npm run test`.
- [x] 24.3 Docs: [DESIGN-GROUPS.md](/docs/DESIGN-GROUPS.md) §8 — the cleaning of what a save brings, and the reference to a
  group; [DESIGN-SETTINGS.md](/docs/DESIGN-SETTINGS.md) §6 — the same in the save of the default group. Check: the docs have
  no names of local variables and no line numbers.

- The user's check:
  - `npm run test` — all the tests are green;
  - (manual) open the dialog of the default group, choose in it a group for the tabs no rule caught, do not save; remove this
    group in the popup; save the dialog — `defaultGroupProps` has no `moveToGroupIfNoneCatchTabRules`;
  - (manual) in a backup choose "move to the group" G for the default group; restore it with the group G unticked in the
    dialog — `defaultGroupProps` has no `moveToGroupIfNoneCatchTabRules`.

## 25. A fact of the browser: the container of a tab the add-on did not create

Decision 20 of `design.md`, the facts of the browser about a tab by a link and a Ctrl+T tab.

- [x] 25.1 Three tests in [round-21.js](/test-addon/tests/round-21.js): the container of a new tab in `tabs.onCreated`, in
  the first request and after the load, from a tab without a container and from a tab in a container — `window.open` from a
  page of the add-on (R21.06), a middle click on a link of a web page (R21.07), Ctrl+T (R21.08). The line of the round in
  [test-addon/README.md](/test-addon/README.md). Check: the tests are seen in round 21.
- [x] 25.2 (manual) The developer runs the three tests in the browser and hands over the report. Check: the report is there,
  Firefox 163.
- [x] 25.3 A new fact in [BEHAVIOR-CREATE-TABS.md](/docs/BEHAVIOR-CREATE-TABS.md), §76, by the report, the expectations in
  the three tests. The number 75 is skipped: it is taken by a fact of round 53, which lies in the developer's stash. Check:
  the expectations of the tests and the text of the fact match.
- [x] 25.4 The same three tests read the opener of the new tab, in `tabs.onCreated` and after the load; a second run of the
  developer, Firefox 163. A new fact in [BEHAVIOR-OPENER.md](/docs/BEHAVIOR-OPENER.md), §22, the expectations in the tests.
  Check: the expectations of the tests and the text of the fact match.

- [x] 25.5 The opener of a tab by a link with `target="_blank"` and by the button "+" on the tab strip is not measured. By the
  word of the developer the first one opens as by a click of the wheel, with an opener (R21.07), the second one as Ctrl+T,
  without an opener (R21.08); so it is written in the risks of `design.md`. Check: the line of the risk in `design.md`.
- [x] 25.6 The test R21.09 in [round-21.js](/test-addon/tests/round-21.js), (manual): Ctrl+T — the address of the new tab in
  `tabs.onCreated`, in its `tabs.onUpdated` and when the tab has settled, next to the page
  `browserSettings.newTabPageOverride` names; its request, container and opener. The test is meant for a profile where the
  new tab page is replaced by another extension, and only prints. The line of the round in
  [test-addon/README.md](/test-addon/README.md). On the address depends when a tab stops being new (decision 20). Check: the
  test is seen in round 21.
- [x] 25.7 (manual) The developer installs an extension that replaces the new tab page, runs R21.09 and hands over the report.
  Check: the report is there, Firefox 163.
- [x] 25.8 A new fact in [BEHAVIOR-CREATE-TABS.md](/docs/BEHAVIOR-CREATE-TABS.md), §77, by the report, the expectations in
  the test. R21.08 listens to the requests: its expectation "there is no request" passed before without a listener. Check:
  the expectations of the tests and the text of the facts match.
- [x] 25.9 A run of R21.09 with the setting of the browser "New tabs: Blank Page" (the developer, Firefox 163): the fact §78
  in [BEHAVIOR-CREATE-TABS.md](/docs/BEHAVIOR-CREATE-TABS.md), the expectation in the test for a profile without a replacing
  extension. Check: the expectations of the test and the text of the fact match.

- The user's check:
  - `T.start('round-21:R21.06:R21.07:R21.08')` in the console of `test-addon` — all the checks meet the expectations;
  - `T.start('round-21:R21.09')` in a profile with an extension that replaces the new tab page — all the checks meet the
    expectations.

## 26. A new tab and an open one: two questions about the container (No. 107)

Decisions 20 and 21 of `design.md`.

- [x] 26.1 Tests in [containers.test.js](/addon/test/containers.test.js), the spec `containers`:
  - the block "An open tab of a group keeps its container unless the group reopens it", three scenarios, for the two with a
    table a test per row;
  - the block "A new tab without a container gets the container of the group", ten scenarios, for the first one a test per row
    of the table. **This block is written already**, 13 tests, together with the finding about the place of the mark; the
    other three blocks of the task are not there yet. How it is built:
    - a tab of the browser the test makes by a call of `background.browser.tabs.create`, past `Tabs.create` of the add-on: to
      the add-on it is a foreign tab, without `skip.created`; with `openerTabId` — a tab opened by a page; with
      `discarded: true` — one born unloaded;
    - the tab loads an address by a call of `background.browser.tabs.update(id, {url})`;
    - a tab that comes back is given by `profile.user.closeTab` and `browser.sessions.restore()`;
    - "while the add-on starts" is the way of the test "A container is removed while the add-on starts": wait for the first
      `menus.create` and create a tab; the test itself checks that `Background/inited` is not set yet;
    - the scenario of a new window opens an ordinary window, `windows.create()` without addresses: the tab that is alone in
      its window gets the group of the window (group 29);
  - the block "A group decides the container of a tab of the web alone": "A saved tab of another address comes back", a test
    per row of the table, and "An open tab of another address is moved into a group";
  - the block "A tab created in a group gets its container by the settings of the group": "A new tab of a group", "A new tab
    in a container the user names", "A saved tab without a container comes back", a test per row of the tables, and "A saved
    tab comes back into a group that reopens".

  Check: before the code red are the rows where a tab without a container in a group that does not change the containers must
  stay as it is: an open one loads an address, is moved into a group, a saved one comes back; a tab of the browser with an
  opener and a tab the browser brought back; "A tab is new until its first load"; "A new tab is moved into a group", where the
  move still recreates the tab at once; "A tab that loads an address right at its birth", "A tab born unloaded on an address
  of the web" and "A tab created while the add-on starts". In the written block seven of the 13 are red before the code:
  `node --test --test-name-pattern="A new tab without a container gets the container of the group"
  addon/test/containers.test.js`. The last three scenarios hold the place of the mark: the first one goes red when the mark is
  set after the wait of `processCreated`, the second one without the condition "the address is not of the web", the third one
  without the condition "the add-on has finished its start".
- [x] 26.2 Code:
  - [utils.js](/addon/src/js/utils.js): new `isWebUrl` (an address `http` or `https` and the source code of such a page,
    `view-source:http…`) and `isBrowserPageUrl` (a page of the browser, but for the empty ones), next to
    [isUrlAllowToCreate](/addon/src/js/utils.js#L198);
  - [tabs.js](/addon/src/js/tabs.js):
    - new `getCookieStoreIdByUrl` (the question about an open tab without the names of the containers of the browser; by the
      address it first of all answers for the tabs the group does not decide for) and `getCookieStoreIdForExisting`;
      [getCookieStoreIdForNew](/addon/src/js/tabs.js#L2076) answers the same as before, the key `temporaryIfGone` passes to
      `getCookieStoreIdForExisting`; a new export `getCookieStoreIdForReopen(tab, containerParams, isFreshTab)` gives the
      container the tab has to stand in: about a new tab it asks `getCookieStoreIdForNew`, about an open one with an address
      of the web `getCookieStoreIdForExisting`, an open tab of another address it leaves in its container;
    - [create](/addon/src/js/tabs.js#L563) and [getCookieStoreIdForCompare](/addon/src/js/tabs.js#L2107) call
      `getCookieStoreIdForExisting`;
    - the mark "new" is a set of the ids of tabs, `markedFreshIds`, a variable of the module next to `pendingOnCreatedById`;
      in the code such a tab is called `fresh` (decision 20 of `design.md`). Five places of decision 20 of `design.md`, the
      block "Where the mark is set, taken off and read", there are no others:
      1. a new `markFreshAndLoadGroup(tab)`: by the object of the tab from the event it checks `mainStorage.inited`,
         `tab.openerTabId === undefined`, `Containers.isDefault(tab.cookieStoreId)`, "`Utils.isWebUrl` about
         `getPageUrl(tab.url)` answers no" and "`tab.pinned` is not set". All are true — it puts the id into the set and gives
         the promise `Cache.loadTabGroup(tab.id)` with `.catch(logger.catchSilent(…))`; otherwise it gives `undefined`;
      2. [onCreated](/addon/src/js/tabs.js#L167) calls `markFreshAndLoadGroup` synchronously, right after
         `pendingOnCreatedById.set(tabId, promise)`, and passes its answer to `processCreated` as the second argument;
      3. [processCreated](/addon/src/js/tabs.js#L187) right after the line `skip.created.delete(tab.id)`, before the exits by
         `skip.removed` and `skipTrackingWindows`, waits for this promise and removes the id from the set when `skipCreated`
         is set or the session has a group;
      4. [onUpdated](/addon/src/js/tabs.js#L271) by its first line, before the check of `skip.removed`, removes the id from
         the set when `Utils.isWebUrl` about `getPageUrl(tab.url)` answers "yes"; the argument `tab` is looked at, not
         `changeInfo`;
      5. [onRemoved](/addon/src/js/tabs.js#L416) by its first line removes the id from the set;
      6. a new export `isFresh(tab)`: whether the set has the id; the id is taken by
         [extractId](/addon/src/js/tabs.js#L2203).

      The check "the address of the page of the tab is of the web" the items 1 and 4 take from one function of the file, they
      do not write it twice;
    - [recreateTabsForContainer](/addon/src/js/tabs.js#L1499) asks `getCookieStoreIdForReopen` and does not read the mark: a
      tab with an address that is not of the web, an empty new one too, the move does not touch. New it calls only the tab the
      request handed it as new: its id is in the new key of `params` of [move](/addon/src/js/tabs.js#L1305), `freshTabIds`, a
      set of ids;
    - [add](/addon/src/js/tabs.js#L1226) creates a new tab of a group: a named container it puts into the tab itself;
      [reconcile](/addon/src/js/tabs.js#L2274) gives a saved tab `assignGroupKeysForExisting`;
    - new `assignGroupKeysForNew` and `assignGroupKeysForExisting`: they put into a tab or into a list of tabs what it carries
      from its group into `create`; the first one also the key `asNew`;
    - [create](/addon/src/js/tabs.js#L563) about a tab with `asNew` asks `getCookieStoreIdForNew` first, then, as about any
      tab, `getCookieStoreIdForExisting`: the container of a created tab is decided in one place;
  - [groups.js](/addon/src/js/groups.js): [restore](/addon/src/js/groups.js#L706) and
    [archiveToggle](/addon/src/js/groups.js#L1049) give the saved tabs `Tabs.assignGroupKeysForExisting`;
    [replaceContainerIds](/addon/src/js/groups.js#L1165) names to its callback the tab itself instead of the sign "this is a
    tab", for a key of the group there is none; [replaceGoneContainers](/addon/src/js/groups.js#L1203) calls
    `getCookieStoreIdForExisting` with this tab, with its address;
  - [cache.js](/addon/src/js/cache.js): a new `loadTabGroup(id)` in the block `groupId`, next to
    [getTabGroup](/addon/src/js/cache.js#L241): a twin of [loadTabSubGroupId](/addon/src/js/cache.js#L252),
    `loadValue(tabs, id, GROUP_KEY)`. Only `markFreshAndLoadGroup` calls it;
  - [background.js](/addon/src/background.js): [onBeforeTabRequest](/addon/src/background.js#L105) reads the mark once, by a
    constant right after `await Tabs.waitOnCreated(tabId)`: `Tabs.isFresh(tabId)`; it does not take the mark off. The
    container of the tab it asks of `Tabs.getCookieStoreIdForReopen` with this answer, in both its places: for the group of
    the tab and for the group whose rule caught it; it recreates the tab with `Tabs.assignGroupKeysForExisting`; a caught tab
    it puts into [moveTabsBatch](/addon/src/background.js#L72) together with the answer whether it is new: the batch keeps it
    for each tab and hands `Tabs.move` the set of the ids of the new ones in the key `freshTabIds`;
  - [windows.js](/addon/src/js/windows.js): [tryRestoreMissedTabs](/addon/src/js/windows.js#L718) gives the tabs of a closed
    window `Tabs.assignGroupKeysForExisting`;
  - [context-menu-tab-new.vue](/addon/src/components/context-menu-tab-new.vue) asks `getCookieStoreIdForNew` about a new tab
    in each container and offers those in which it will stay.

  Check: the tests of task 26.1 are green; in `npm run test` only the test of task 28.1 is red, it waits for the code of task
  28.3.
- [x] 26.3 Docs: [DESIGN-GROUPS.md](/docs/DESIGN-GROUPS.md) §9 — the two questions about the container and their table, which
  tab is new, who says so at the creation, for tabs of which addresses a group decides, and §8 — whom the cleaning of removed
  containers and the creation of a tab ask, and that the walk over the containers of a group names to the callback the tab
  whose container it changes; [DESIGN-PARAMS.md](/docs/DESIGN-PARAMS.md) §2 — whose key `temporaryIfGone` is, and the new key
  of the move, `freshTabIds`. About the mark "new" this is written, in English, by decision 20 of `design.md`:
  - [DESIGN-GROUPS.md](/docs/DESIGN-GROUPS.md) §9, a new paragraph "A fresh tab" after the table of the two questions:
    - what a new tab of the browser is: the table of the conditions of decision 20 — the condition, whom it cuts off and why
      such a tab is an open one, with links to the facts (`BEHAVIOR-CREATE-TABS.md` §23, §27, §29, §46, §76, §77,
      `BEHAVIOR-OPENER.md` §15, §22);
    - how long the tab is new: until its first page of the web or until it is closed; that the mark lives in the memory of the
      background and does not outlive a restart of the add-on;
    - the five places by their names: `Tabs.onCreated` sets, `processCreated` takes off for the add-on's own tab and for a tab
      with a group in its session, `Tabs.onUpdated` and `Tabs.onRemoved` take off, `onBeforeTabRequest` reads through
      `Tabs.isFresh` — and in one phrase for each why right there (the block "Where the mark is set, taken off and read");
    - that a request does not take the mark off and why; that the move does not read it;
    - the table "what comes out on each way" of decision 20;
  - [DESIGN-EVENTS.md](/docs/DESIGN-EVENTS.md) §1, one sentence where the wait of 50–70 ms is spoken of: `Tabs.onCreated`
    does one thing before the wait — sets the mark of a new tab by the snapshot of the event and begins the read of its
    session, because the event with the address comes before the end of the wait (§23); with a link to `DESIGN-GROUPS.md` §9;
  - [DESIGN-CACHE.md](/docs/DESIGN-CACHE.md) §4: `Cache.loadTabGroup` reads the group from the session of a tab the cache has
    not seen yet; the read begins in `tabs.onCreated` and stands in the queue of the key before any write of a group to this
    tab — so a new tab differs from one that came back.

  Check: the docs have no names of local variables and no line numbers.

- The user's check:
  - `npm run test` — only "The cloud names the tab of a new window as another device created it" is red, a test of group 28;
  - (manual) give a group with two tabs, in `Work` and without a container, the container `Work`, do not turn on the option
    "change the container if it is another one". F5 on both tabs — neither is reopened. With a middle click open a link from
    the tab without a container — the new tab is without a container. Ctrl+T and a navigation to a site — the tab is reopened
    in `Work`. The button "new tab" in the popup — the tab is in `Work`. Close the tab without a container and bring it back
    with Ctrl+Shift+T — it is without a container and stays so at a navigation;
  - (manual) turn the option on. F5 on the tab without a container — the tab is reopened in `Work`. A middle click on a link
    from a tab without a container — the new tab is in `Work`;
  - (manual) the place of the mark: no group has a container, catch rules or the option on. With a middle click on a bookmark
    open it in a new tab and wait for the load. Give the group of the window the container `Work`, do not turn the option on.
    F5 on this tab — the tab is the same, without a container;
  - (manual) the scenario "A new tab shows a page of an add-on first" of the spec `containers`: with an extension that
    replaces the new tab page and the option off press Ctrl+T and go to a site — the tab is reopened in `Work`.

## 27. The cloud names a tab by the container its group gives it (No. 108)

Decision 22 of `design.md`.

- [x] 27.1 Tests in [cloud-sync.test.js](/addon/test/cloud-sync.test.js), the spec `cloud-sync`: the block "The cloud names a
  tab by the container its group gives it", eight scenarios, for the three with a table a test per row. Check: before the code
  red are "A tab the group has not reopened yet goes up under the container of the group", "The cloud names a tab the device
  has not reopened yet", "One address in the container of the group and outside it" and the two rows of "A cloud that names a
  tab as it stood" with the cloud trusted; the rest are green before the code too: they hold what the edit must not break. And
  the scenario "A group the cloud takes out of the archive" of the block "A tab from the cloud opens in the container the
  cloud names": with the new search of pairs and without the edit of the branch of the unarchiving it is red, the tab is
  created without a container.
- [x] 27.2 Code in [cloud.js](/addon/src/js/sync/cloud/cloud.js):
  - [prepareCloudTabs](/addon/src/js/sync/cloud/cloud.js#L577) gets the group and gives each tab of the record the container
    the group gives it: `Tabs.getCookieStoreIdByUrl` with the names of the merge;
  - [matchTabs](/addon/src/js/sync/cloud/cloud.js#L539) gets the group and looks for pairs in one pass, by the address and the
    same container; with the local data trusted both get the local group — `prepareCloudTabs` in
    [prepareCloudGroup](/addon/src/js/sync/cloud/cloud.js#L594), `matchTabs` in the loop over the local groups — and in
    [syncTabs](/addon/src/js/sync/cloud/cloud.js#L712) the group of the cloud;
  - in `syncTabs`, when the cloud takes a group out of the archive, a tab with a pair takes the container of the record of the
    cloud.

  Check: the tests of task 27.1 are green; in `npm run test` only the test of task 28.1 is red, it waits for the code of task
  28.3.
- [x] 27.3 Docs: [DESIGN-CLOUD-UPLOAD.md](/docs/DESIGN-CLOUD-UPLOAD.md) — §3, how tabs are compared at a union, and §7: under
  which container a tab goes into the record of the cloud, how the sync looks for its pair, the step about the creation of
  tabs; [DESIGN-GROUPS.md](/docs/DESIGN-GROUPS.md) §9 — the rule in the names of the merge. Check: the docs have no names of
  local variables and no line numbers.

- The user's check:
  - `npm run test` — only "The cloud names the tab of a new window as another device created it" is red, a test of group 28;
  - (manual) two devices with one gist. Give a group a container and turn the option on; on the first device the group has a
    tab without a container, opened before that. A sync on the first, a sync on the second — on the second the tab is created
    in the container of the group at once. One more sync on each — both have one such tab, the gist is not uploaded, on the
    first one the tab is without a container still.

## 28. The new tab page in the cloud (No. 109)

Decision 23 of `design.md`.

- [x] 28.1 A test in [cloud-sync.test.js](/addon/test/cloud-sync.test.js), the spec `cloud-sync`: the block "The new tab page
  has one address in the cloud", the scenario "The cloud names the tab of a new window as another device created it". Check:
  before the code it is red, the sync closes the tab `about:home` and creates a new one in its place.
- [x] 28.2 Tests in [cloud-sync.test.js](/addon/test/cloud-sync.test.js), the same block: "The address a tab goes up under", a
  test per row of the table, "A new tab from the cloud" and "A blank tab is no new tab". Check: before the code the row
  `about:home` is red; the rest are green before the code too: they hold what the edit must not break.
- [x] 28.3 Code in [cloud.js](/addon/src/js/sync/cloud/cloud.js):
  - a new `getCloudUrl`: the address the cloud names a tab by — `about:newtab` for `about:home`, `about:newtab` and the
    address of the new tab page of the device, the rest as it is;
  - [prepareCloudTabs](/addon/src/js/sync/cloud/cloud.js#L577) gives the tabs of the record this address,
    [matchTabs](/addon/src/js/sync/cloud/cloud.js#L539) compares both sides by it;
  - a new `getNewTabPageUrl`: the address of the new tab page of the device. With the permission `browserSettings` — from
    `browserSettings.newTabPageOverride`; without it — a probing once per session of the browser: a pinned inactive tab
    without an address through [create](/addon/src/js/tabs.js#L563), a read of its address for no longer than 100 ms, the
    address in a variable of the module and in `storage.session`, the tab is closed.
    [sync](/addon/src/js/sync/cloud/cloud.js#L132) calls it at its beginning.

  Check: the tests of tasks 28.1 and 28.2 are green, `npm run test`.
- [x] 28.4 Docs: [DESIGN-CLOUD-UPLOAD.md](/docs/DESIGN-CLOUD-UPLOAD.md) §7 — under which address the new tab page goes into
  the cloud, how a device looks for its pair and creates it, where it knows the address of its own new tab page from; §5 —
  what the probing does not cover. Check: the doc has no names of local variables and no line numbers.

- The user's check:
  - `npm run test` — all the tests are green;
  - (manual) the scenario "An add-on replaces the new tab page of the device" of the spec `cloud-sync`: the second device has
    an extension that replaces the new tab page. On the first one the tab of a new window is active in a group; a sync on the
    first, a sync on the second — on the second one tab is created, with the page of the extension. Two more syncs on each —
    there are no more tabs, the gist is not uploaded. Check with the permission `browserSettings` of the add-on on the second
    device and without it.

## 29. The only tab of a window gets the group (No. 110)

Decision 24 of `design.md`. The group is done before group 26: the scenario of a new window of task 26.1 holds only with it.
The specs do not change: the groups have no spec of their own, the tests of the group are promises of the modules.

- [x] 29.1 Three tests in [round-45.js](/test-addon/tests/round-45.js), the answer of `tabs.move` and the events: a tab that
  is alone in its window, in its own window — to its own index, to the end and past the end with the window named (R45.15);
  the list "the only tab of a window, then a tab of another window" into this window (R45.16); an unpinned tab to an index
  among the pinned ones and a pinned one to an index among the rest (R45.17). The tests only print: the fact is not written
  yet. The line of the round in [test-addon/README.md](/test-addon/README.md). Check: the tests are seen in round 45.
- [x] 29.2 (manual) The developer runs the three tests in the browser and hands over the report. Check: the report is there,
  Firefox 163.
- [x] 29.3 A new fact in [BEHAVIOR-MOVE-TABS.md](/docs/BEHAVIOR-MOVE-TABS.md), §11, by the report, the expectations in the
  three tests. The fact is linked by: the comment of the block in [moveNative](/addon/src/js/tabs.js#L1593), the paragraph
  about the answer of a move in [DESIGN-GROUPS.md](/docs/DESIGN-GROUPS.md) §2, the row `tabs.move` of the table in
  [browser-stub/README.md](/browser-stub/README.md) and the comments of the stub and of its test that now have "by the
  Firefox sources". Check: the expectations of the tests and the text of the fact match.
- [x] 29.4 Tests:
  - [groups.test.js](/addon/test/groups.test.js), the block "groups.js: a new group takes the tabs of its window": a group
    from the popup in a window with one tab and the group of a new window by the setting;
  - a new [tabs.test.js](/addon/test/tabs.test.js), the block "tabs.js: the answer of a move": the list "the only tab of a
    window, then a tab of another window" — the answer names both, in order; a tab sent across the border of the pinned ones
    is not named in the answer;
  - [containers.test.js](/addon/test/containers.test.js), the scenario "The tab of a new window that gets a group" opens an
    ordinary window, `windows.create()` without addresses;
  - from [cloud-sync.test.js](/addon/test/cloud-sync.test.js), the test of task 28.1, the comment about a tab that does not
    get into the group leaves; the second tab stays, the scenario has it.

  Check: before the code red are both tests of `groups.test.js`, the first test of `tabs.test.js` and the scenario of a new
  window; the test of the refusal at the border of the pinned ones is green before the code too: it holds what the edit must
  not break.
- [x] 29.5 Code: [moveNative](/addon/src/js/tabs.js#L1593) right after the call of the browser, when the answer is shorter than
  the request, brings back into the answer a tab that is not there, if it stays in its window and the window has no one but it
  and the tabs this call brought from other windows; the answer goes in the order of the list. The block stands in the
  function itself, without a separate one. Check: the tests of task 29.4 are green; `npm run test` is red only by the tests
  that wait for the code of groups 26 and 28: seven tests of the block "A new tab without a container gets the container of
  the group" and the test of task 28.1.
- [x] 29.6 Docs: [DESIGN-GROUPS.md](/docs/DESIGN-GROUPS.md) §2 — what the answer of a move names and why it has a tab that is
  alone in its window, and does not have a tab the browser refused; [addon/test/README.md](/addon/test/README.md) — what
  `groups.test.js` and `tabs.test.js` check. Check: the docs have no names of local variables and no line numbers.
- [x] 29.7 A test of the stub: the scene R45.16 in the test "tabs.move to another window" in
  [browser-stub.test.js](/browser-stub/browser-stub.test.js) — the only tab of a window first in the list, after it a tab of
  another window. The model of the stub was not changed. Check: `node --test browser-stub/browser-stub.test.js`.

- The user's check:
  - `npm run test` — red are only seven tests of the block "A new tab without a container gets the container of the group" and
    "The cloud names the tab of a new window as another device created it";
  - `T.start('round-45:R45.15:R45.16:R45.17')` in the console of `test-addon` — all the checks meet the expectations;
  - (manual) open a new window, it has one tab; in the popup of this window create a group — the tab stands in the new group;
  - (manual) turn on the setting "create a group for a new window" and open a new window — in the popup the group of the
    window has one tab, the tab of this window.

## 30. The stub: the settings of the browser, a tab without an index, the names of the stores (No. 109)

Decision 25 of `design.md`. The group is done after the code of task 28.3: without it two tests are red, and the check of 28.3
does not pass. The models in the stub were written by two agents by an assignment, the first one wrote two requirements of the
spec `test-browser` too; the rest of the spec and the check are without agents.

- [x] 30.1 The stub: all the settings of `browserSettings`, with `colorManagement`, by the sources of Firefox 160.0
  ([BROWSER_SETTINGS](/browser-stub/browser-stub.js#L5100)); the tests in
  [browser-stub.test.js](/browser-stub/browser-stub.test.js), the spec `test-browser`: the block "The settings of the browser
  follow its preferences", ten scenarios, for the seven with a table a test per row. Check:
  `node --test browser-stub/browser-stub.test.js`; "Browser settings from the cloud" in
  [settings.test.js](/addon/test/settings.test.js) is green.
- [x] 30.2 The stub: the place of a tab without an index and without an opener
  ([placeAfterActiveOf](/browser-stub/browser-stub.js#L6774)); the block "A tab created without an index lands by what the
  strip shows", three scenarios, for the two with a table a test per row. From
  [getNewTabPageUrl](/addon/src/js/sync/cloud/cloud.js#L145) `index: 0`, put there for the sake of the stub, is removed.
  Check: three tests "What each place carries" in [addon-data.test.js](/addon/test/addon-data.test.js) are green.
- [x] 30.3 The stub: the names of the stores by the browser of the profile
  ([STORE_NAMES](/browser-stub/browser-stub.js#L187)) and the tool `profile.cookieStore(name)`; the block "The cookie stores
  are named as the browser of the profile names them", eleven scenarios, for the seven with a table a test per row; the row
  `profile.cookieStore` in the scenario "A tool called with arguments of a wrong form". Check: "A browser with another name of
  the default container" in [cloud-sync.test.js](/addon/test/cloud-sync.test.js) is green.
- [x] 30.4 The doc of the stub: [browser-stub/README.md](/browser-stub/README.md) — the tables of `launch` and of a tab, the
  tools, "Windows and tabs", the coverage table, the lists "not modeled" and of the simplifications. Check: the coverage table
  has no row "every other setting of `browserSettings` — not modeled".
- [x] 30.5 A fact: in [BEHAVIOR-CREATE-TABS.md](/docs/BEHAVIOR-CREATE-TABS.md) §73 — Firefox refuses `icecat-default`, by the
  words of the developer, without a round. Check: the text of the fact and the model of the stub match.
- [x] 30.6 Code and docs: [getNewTabPageUrl](/addon/src/js/sync/cloud/cloud.js#L145) creates the probing tab with `index: 0`:
  the browser needs the index (decision 23 of `design.md`); [DESIGN-CLOUD-UPLOAD.md](/docs/DESIGN-CLOUD-UPLOAD.md) §7. Check:
  `npm run test`.
- The user's check:
  - `npm run test` — all the tests are green;
  - `openspec validate container-bugs --type change --strict` — one line, `Change 'container-bugs' is valid`.
