# Design

## Context

What this is for is in `proposal.md`, the section Why. What determines the decisions:

- The description of a container comes into the add-on by two ways: from a backup
  ([findExistOrCreateSimilar](/addon/src/js/containers.js#L230), called by
  [restoreBackup](/addon/src/background.js#L1252)) and from the gist
  ([mapContainers](/addon/src/js/sync/cloud/cloud.js#L1239), the container is created by
  [syncContainers](/addon/src/js/sync/cloud/cloud.js#L1190)).
- Both ways first look for the same container by the name, the color and the icon and only then create one.
- The browser refuses an unknown icon and color: `Invalid icon robot for container` (the sources of Firefox 153, 161 and 162,
  `ext-contextualIdentities.js`; measured on 163, [BEHAVIOR-CREATE-TABS.md](/docs/BEHAVIOR-CREATE-TABS.md) §74). The former
  names of colors, `toolbar` and `turquoise`, it takes, but returns the container with the new ones already, `gray` and
  `cyan`.
- The containers of the profile itself Firefox 153 converts to the new names at the first run (`migrate5to6` in
  `ContextualIdentityService.sys.mjs`). The add-on 6 works only with 153, so data of the format 6 has no former names: they
  are left in the backups of versions before 6. The storage has no descriptions of containers, and the cloud appeared in 6.
- A restore with the clearing wipes the storage by its first step, so a refusal at the creation of a container leaves the
  add-on without data.
- The colors and icons of containers belong to the browser and change from version to version and from fork to fork: a name is
  added, renamed, removed. A fork can stand on an old version for long. The add-on does not know the future names.

## Goals / Non-Goals

**Goals:**

- An unknown icon or color stops neither a sync nor a restore.
- A repeated restore and the next sync find the container already taken or created.
- The gist is not uploaded in a circle, the copies of tabs do not grow.
- A device does not rewrite the description of a container in the gist: each device shows it as it can.
- The code is simple: the answer depends only on the data and on the browser. There is no state between syncs, no guessing, no
  list of the names of colors and icons and no table of renamings in the add-on.
- The user's data is not lost: the tabs, the groups and the containers stay.

**Non-Goals:**

- To tell a container after its name, color or icon has changed: to the add-on it is another container. A one-time opening of
  the tabs anew in such cases is accepted (the section Risks).
- To change the order of the steps of the restore: the clearing stays the first one.
- The other bugs of the list of `proposal.md`: their decisions will be added here when their turn comes.
- The hotkey "a new tab in the container of the group": a new function, a separate change (decision 20).

## Decisions

1. **The colors and icons are told by the browser itself, once per context.**
   [containers.js](/addon/src/js/containers.js) asks `getSupportedColors` and `getSupportedIcons` in the same place where it
   reads the containers, at the creation of the shared state of the module ([load](/addon/src/js/containers.js#L87)), and
   holds two lists of names. When the browser refuses, the read is repeated, as the read of the containers is (decision 10).

   The alternative is a list of our own in the constants of the add-on. Rejected: it goes out of date with every version of
   Firefox.

2. **Which container of the browser a description names is decided by one function, in two steps.**
   [toSupportedLook](/addon/src/js/containers.js#L272) in [containers.js](/addon/src/js/containers.js) gets the description of
   a container and all the descriptions of the same data and gives the name, the color and the icon this container will have in
   this browser. Both ways use it: [restoreBackup](/addon/src/background.js#L1252) and
   [mapContainers](/addon/src/js/sync/cloud/cloud.js#L1240). It keeps nothing: it is called anew where an answer is needed.
   From there on all is as it was: the restore hands the answer to
   [findExistOrCreateSimilar](/addon/src/js/containers.js#L311), the sync compares the common names of the merge by it.

   The string of the name, the color and the icon by which containers are compared is made by one function for the whole
   add-on, [getLookKey](/addon/src/js/containers.js#L250): both `toSupportedLook` and the common names of the sync use it.

   1. A description stays with its own look when the browser has a container with exactly this name, color and icon, or when
      the browser knows both the color and the icon.
   2. Otherwise the color or the icon is unknown to the browser: the description gets the first look of the lists of the
      browser that no other description of the same data has. The unknown part is gone through first: an unknown icon goes
      through all the icons with its own color and only then through the other colors, an unknown color the other way round.

   Then the description names the container of the browser with this look, and if there is none, the container is created. The
   comparison is always full, by the name, the color and the icon. Temporary containers are not taken.

   The answer depends only on the descriptions of the data, the lists of the browser and the looks of its containers:
   - the descriptions are gone through in one order, whatever the order in the data, equal descriptions are one description;
   - two different descriptions never get one container;
   - the same data gives the same answer: a repeated restore creates nothing, the next sync finds the container created by the
     last one.

   Step 1 checks the exact match also for a description with an "unknown" icon: the browser can remove a name from the list and
   leave it on the container itself. Without this such a container did not tell itself in the gist, and the gist was uploaded in
   a circle.

   Alternatives:
   - replace the unknown by the first of the list, with no check of whether it is taken (so it was) — rejected: two
     descriptions get one container, and the copies of tabs grow without an end (the section "The analysis of No. 86",
     variant 2);
   - take the only own container with the same name and the same known part — rejected by the developer after the analysis: this
     is guessing, it can take another container with someone else's cookies and breaks a repeated restore (variant 4);
   - a memory of the sync — rejected by the developer after the analysis: it has to be looked after, and there are too many
     states (variant 5);
   - open the tabs of an unknown container in a temporary one — rejected by a run: in the gist all the temporary ones have one
     name, the device writes it to the tab instead of its container, and the copies grow (variant 6);
   - a table of renamings — rejected: the add-on does not know the future names.

3. **A device does not rewrite the description in a backup and in the gist.**
   The file of a backup does not change as it is. In a sync [syncContainers](/addon/src/js/sync/cloud/cloud.js#L1190) puts a
   container into the gist under the description the gist already has, whatever it is on the device. There is no description —
   the look is taken from the browser. [mapContainers](/addon/src/js/sync/cloud/cloud.js#L1240) does not change the data of the
   gist and does not mark the gist.

   The design assumed that the description in the gist suits every device. Now it is possible that one device cannot show what
   another one knows. A device that wrote its own look into the gist makes of the container another one for all who know the
   former name, and each of them answers with a copy of the tabs, sync after sync.

   A container the sync has to create is created only when the merged local data names it: `toSupportedLook` itself creates
   nothing.

4. **The add-on does not remember containers between syncs and does not guess.**
   The balance chosen by the developer: the least code that has no circles of uploads and no growth of copies, and the data is
   not lost. The cases such code does not cover are rare and cost a one-time opening of the tabs anew (the section Risks). The
   memory of the sync and the step "the only own container" closed these cases, but each brought its own: the user can rename a
   container or make a new one at any moment, the browser can be updated, and there become too many states to take all of them
   into account. What exactly broke is written in the section "The analysis of No. 86".

5. **The former names of colors are converted by the migration entry "6", and no one else knows of them.**
   The entry "6" ([migration](/addon/src/js/migrations-main.js#L56)) goes over `containers` of the data and changes `toolbar` to
   `gray`, and `turquoise` to `cyan`. It judges by the data itself, without a question about the place, as the other steps of
   the entry do. There is no `containers` or no color — there is nothing to change.

   This is enough: a backup of a version before 6 always goes through the migration on the options page, before the dialog of
   the restore, and data of the format 6 has no former names (the section Context). The entry "6" may be extended: version 6 is
   not published.

   Checked on a prototype on the stub: a container of an old backup finds its container in the profile, and if there is none, it
   is created with its own color (`sandbox/container-bugs/renamed-color-probe.test.js`).

   Alternatives:
   - do nothing, decision 2 will take a former name for an unknown color — rejected: `turquoise` gets the first color of the list
     and loses its own, and a second container appears next to the container `cyan`;
   - convert the names in `toSupportedLook` — rejected: the working code would for ever carry logic for old files.

6. **A container with a description is looked for only by its name, color and icon, its id is not looked at.**
   The design assumed that an id of a backup means the same container in this profile. But an id has a meaning only in the
   profile that gave it. [findExistOrCreateSimilar](/addon/src/js/containers.js#L260) first of all checked whether the browser
   has such an id, and did not reach the comparison of the descriptions. A run on the stub
   (`sandbox/container-bugs/restore-ids-probe.test.js`) gave three consequences of one cause:
   - the profile has another container under this id: the tabs of `Work` open in `Personal`;
   - there is a temporary container under this id: the group gets bound to it;
   - the id has just been taken by a container created by this same restore: `Work` and `Shop` become one container.

   Now the id is checked only when there is no description. So the function is called by
   [reconcile](/addon/src/js/tabs.js#L2238): by this step the data is already named by the ids of this profile. The sync
   compares containers the same way, without the id.

   The ids of the backup are converted into the ids of the profile before the values of this profile are added to the data of
   the backup. [restoreBackup](/addon/src/background.js#L1252) completes the restored default group and the groups of old
   backups with the keys of the local default group ([DESIGN-DATA.md](/docs/DESIGN-DATA.md) §6), and these hold ids of this
   profile. While the pass over the containers went after this, a local id was read as an id of the backup: the default group
   that opened tabs in `Personal` passed into `Work`, described in the backup under the same id (checked on the stub:
   `sandbox/container-bugs/review/local-ids-remapped.test.js`). Now the pass goes over the data as the dialog of the restore
   gave it, right after the change of the title of the temporary container, and does not see the local values.

   Alternatives:
   - trust the id when the name matches too — rejected by the developer: this makes the code more complex, and without a full
     comparison there is no certainty that the container is the very one: a fully matching one can stand further in the profile;
   - trust the id when the color and the icon match — rejected: two different containers often have them the same;
   - a label of the profile in the backup — rejected: this is a new key of the format, and it will not help the backups of the
     past versions.

7. **A container the backup names and does not describe is described by the migration entry "6": its name is its id.**
   The design assumed that an id of the file means something in this profile when there is no description: such an id was taken as
   it is. But an id has a meaning only in the profile that gave it (decision 6), and where the file is from the add-on does not
   know. A run on the stub before the edit (`sandbox/container-bugs/review-82/no-identity.test.js`): a tab and a pinned tab with
   an id without a description open in `Personal`, which stands in the profile under this id; the tabs of two unknown containers
   get into one temporary one (No. 82).

   Such ids are only in the backups of versions before 6. Their `createBackup` described the containers of the tabs of groups,
   the container of a group and the caught containers, and left without a description the containers of the pinned tabs, of the
   list of exclusions of a group, of the default group, and removed containers (`v5.3.1:addon/src/stg-background.js`). Version 6
   describes everything it names, and a gist is only of version 6.

   The entry "6" ([migration](/addon/src/js/migrations-main.js#L56)) goes over everything in the data that names a container and
   gives each id without a description one: the id itself for the name, the color `gray`, the icon `fingerprint`. Firefox 153 has
   both names. The temporary container and "no container" are not described. The storage is skipped: the ids there are ids of the
   browser itself. From there on goes the usual way of a described container (decisions 2 and 6): the container with this look is
   taken or created.

   What this gives:
   - an id without a description from the file does not reach the working code;
   - the tabs of different unknown containers get into different containers, the tabs of one into one;
   - a repeated restore finds the container created by the first one;
   - as many containers are created as there are different ids without a description, not as there are tabs.

   The step of [restoreBackup](/addon/src/background.js#L1252) that cleaned the restored groups of containers without a
   description is removed: the dialog of the restore no longer gives such data. The call of
   [findExistOrCreateSimilar](/addon/src/js/containers.js#L320) without a description stays: through it `reconcile` gets the
   common temporary container of the restore (decision 8).

   A file or a gist of version 6 from which the description of a container was removed by hand the add-on does not mend. The
   developer's rule: the add-on replaces what is lacking when it can work on and this is right by the meaning; to replace what the
   user or a script of theirs removed is to hide a mistake; the working code does not carry a mountain of checks of the shape of
   the data. A migration entry is frozen and does not depend on the functions of the modules, so its block is neither a model for
   the working code nor a double of it.

   Alternatives:
   - a temporary container per such tab — rejected by the developer: a group of a thousand tabs gives a thousand containers;
   - one temporary container for all — this is exactly No. 82;
   - remove the id from the keys of the group, and open the tab by the settings of the group, as for a removed container —
     rejected: which tabs were together is lost, and the list of exclusions and the container of the default group are gone;
   - a function in the working code for all the entries of data — rejected by the developer: this is a debt of the past versions,
     and the migration has to carry it.

8. **A saved tab and an open one are one tab by the address and by the container the backup names it by.**
   The design assumed that the id of the container of a saved tab can be compared with the id of an open one. For a tab of a
   temporary container the data has `temporary-container`, and for a tab of a removed one what the settings of the group gave.
   [reconcile](/addon/src/js/tabs.js#L2249) first created a new temporary container for such a tab, and then compared the ids: an
   open tab never matched. A run on the stub before the edit (`sandbox/container-bugs/review-82/no-identity.test.js`): the
   profile's own backup, a restore with the clearing — a tab of a temporary container and a tab of a removed container (No. 84)
   are open twice.

   The pinned tabs had the rule of the comparison already, in [restoreBackup](/addon/src/background.js#L1252): all the temporary
   containers are one, a removed one is a temporary one. Now it is in one place,
   [getCookieStoreIdForCompare](/addon/src/js/tabs.js#L2094) in [tabs.js](/addon/src/js/tabs.js). It gives the container of a tab
   as the backup names it:
   - a container the browser has — as it is; a tab without a container — "no container";
   - any temporary container — the record `temporary-container`;
   - the container is gone — the answer of [getCookieStoreIdForExisting](/addon/src/js/tabs.js#L2063) with the key
     `temporaryIfGone`: so the cleaning before the saving replaces it, by the settings of the group.

   There is no separate function for a tab being created any more: the replacement of a removed container by a temporary one is
   turned on by the key `temporaryIfGone`, and it is set by `Tabs.create`, the cleaning of saved tabs and
   `getCookieStoreIdForCompare`. `getCookieStoreIdForCompare` is called by the pinned tabs and by `reconcile`: for a tab of a group
   with the settings of this group, for a pinned one with a clean group (decision 26). `reconcile` lays the free open tabs out by
   the address and the container once per group and takes from the layout; a container is assigned to a saved tab only when it has
   to be created.

   How many temporary containers a restore creates this decision does not change: one for all the tabs of a temporary container
   that had to be created. So it is meant by the developer: a tab of a temporary container does not live long and does not travel
   by backups.

   Alternatives:
   - bring only the id itself to `temporary-container`, without the settings of the group — rejected: a tab of a removed container
     is saved by the settings of the group, and without them No. 84 stays;
   - compare by the container the tab would open in by the settings of the group, for any tab — so it was made at first and
     rejected after the review (checked on the stub: `sandbox/container-hunt/data/restore.test.js`,
     `sandbox/container-hunt/data/steal2.test.js`). A group that reopens tabs in its container took an open tab of another
     container, and with one address in two groups the tabs changed groups. And a tab without a container excluded from the
     reopening opened twice: the open one has an id, the saved one has none, and the exclusion found only the first.

9. **The clearing of the add-on itself renames the temporary containers to the title of a new install.**
   The design assumed that the title of the temporary container changes only through the setting, and the containers are renamed
   together with it. The clearing wipes the setting past this way: there is no event about it. The add-on tells a temporary
   container only by its name, the title and the number, so after the reload a container with the former title is an ordinary one
   already (checked on the stub on both ways: `sandbox/container-bugs/review-62/clear-addon.test.js`,
   `sandbox/settings-module/restore-temporary-title-probe.test.js`).

   [clearAddon](/addon/src/background.js#L1411) calls
   [updateTemporaryContainerTitle](/addon/src/js/containers.js#L419) with the title of a new install while the storage is still
   whole and the former title is in memory. A restore with the clearing goes through `clearAddon`, so both ways are closed; the
   title of the backup, if there is one, the restore sets next, as before.

   Alternatives:
   - remove the temporary containers at the clearing — rejected: the browser closes the tabs of a removed container, and the
     clearing does not touch the tabs;
   - a label of a temporary container that does not depend on the title — rejected: a container of the browser has nowhere to write
     it but the name, the color and the icon.

   After a removal of the add-on and a new install there is nowhere to learn the former title from: such containers stay ordinary.

10. **The add-on reads the containers, the colors and the icons again until the browser answers.**
    The design assumed that an empty list of containers means "the browser has no containers". Now it is possible that the list was
    not read: [loadContainers](/addon/src/js/containers.js#L102) caught the refusal of the browser and gave an empty list, and until
    the end of the session one did not differ from the other. In 5.3.1 a refusal stopped the start, and the cleaning of the groups
    with a list that was not read did not go (`v5.3.1:addon/src/js/containers.js`, `v5.3.1:addon/src/stg-background.js`).

    What an empty list gave instead of one that was not read:
    - the cleaning at the start ([replaceGoneContainersInStorage](/addon/src/js/groups.js#L1208)) wiped the containers from the keys of
      the groups and of the default group, and the sync took this into the cloud (checked on the stub:
      `sandbox/container-hunt/data/unreadable.test.js`);
    - the rest by the code:
      - [create](/addon/src/js/tabs.js#L563) opened a tab of an existing container in a new temporary one;
      - a group with the reopening recreated an open tab without a container;
      - [onUpdated](/addon/src/js/containers.js#L152) failed at any change of a container: memory has no former one;
      - a backup and a sync saved the open tabs without their containers;
      - a sync and a restore created doubles of existing containers;
      - the background sent its empty list to the pages.

    With empty lists of colors and icons from [loadSupported](/addon/src/js/containers.js#L117)
    [toSupportedLook](/addon/src/js/containers.js#L281) failed on a container the profile has not, and a restore with the clearing had
    wiped the storage by this moment already.

    Now both reads are repeated. The behavior is copied from [load](/addon/src/js/extensions.js#L78) in
    [extensions.js](/addon/src/js/extensions.js): a refusal is written into the log as a `warn`, in 50 ms the read goes again. There are
    600 attempts, that is, 30 seconds of waiting: so much is enough both for an old computer and for a profile with a big number of tabs
    (the developer). If the browser has not answered after all, the last refusal is written not as a `warn` but as an `error`, and the
    read throws it: the answer of the browser itself gets into the saved errors. It cannot be written after the loop: a refusal written
    as a `warn` already does not go into the saved errors ([DESIGN-LOGGER.md](/docs/DESIGN-LOGGER.md) §3). The module does not load, and
    the context does not start until a restart of the add-on; the data is whole. `load` in `extensions.js` got the same limit: there a
    refusal after the limit at an event of the extensions leaves the former list. The shared state of the module holds one promise of the
    load ([DESIGN-MODULES.md](/docs/DESIGN-MODULES.md) §2), so all the instances of the module wait for one read. The code that imports the
    module is not executed until it has succeeded: [init](/addon/src/background.js#L1554) does not begin, the listeners are not put on, the
    sync does not go. A page of the add-on reads by itself and waits the same way.

    The rule stands where the state enters, at the owner of the list: a list that was not read is nowhere in the add-on.

    Whether the browser refuses `contextualIdentities.query` is not measured. Something else is known: the start of the background is put
    off by 200 ms because of errors at the start next to extensions of containers; in 5.3.1 the containers were read after this delay, and
    in 6 they are read at the load of the module, before it.

    Alternatives:
    - do not run the cleaning at the start when the list was not read (the hypothesis of the record of the bug) — rejected: a local check
      removes one consequence of seven;
    - a label "not read" in the state of the module and a check in `init` — rejected: a label and checks in two places, the pages are not
      closed;
    - remove the `catch`, so that the module does not load at once — rejected: a temporary refusal leaves the add-on not working until a
      restart;
    - wait for the answer without a limit — so it was made at first and rejected by the developer: a loop without an end looks dangerous,
      and with an eternal refusal the log has only `warn`, which pushes the other records out;
    - read in `init`, as in 5.3.1 — rejected: this is a rework of the load of the shared state for all the pages.

11. **A container that became a temporary one is a removed one to the keys of a group.**
    The design assumed that a container the browser knows by its id is an ordinary one, and a key of a group can name it. Now it is
    possible that the container under this id has become a temporary one: the user gave it the name of a temporary one. The data names any
    temporary container by the one record `temporary-container`, and its id tells it nothing.

    [onUpdated](/addon/src/js/containers.js#L157) tells of such a renaming by the event `removed`, and the cleaning
    [replaceGoneContainers](/addon/src/js/groups.js#L1171) is run, but it found the container and changed nothing. A run on the stub before
    the edit (`sandbox/container-hunt/live/probe.test.js`, the test D): the group is left with `newTabContainer` and `catchTabContainers`
    with the real id, both new tabs of the group are open in this one container, a backup names the id without a description, and after a
    restart the container is removed as an unused temporary one, and the group is without a container. A saved tab of an archive was left
    with the real id the same way (by the code).

    Now the cleaning takes such a container as a removed one:
    - a key of a group and of the default group loses it: the group is without a container, the lists of the catching and of the exclusions
      are without this id;
    - a saved tab gets `temporary-container`, as any tab saved in a temporary container
      ([prepareForSaveTab](/addon/src/js/tabs.js#L2008)); the settings of the group are not asked for it: a tab of a temporary container
      stays in a temporary one with any settings;
    - the record `temporary-container` in `newTabContainer` stays: this is the user's choice "open in a temporary one".

    The rule stands in one place, in the cleaning, so it works for a backup with a sync (`AddonData.load`) too, and at the start.

    The alternative — give the group `newTabContainer: temporary-container` (the hypothesis of the record of the bug) — is rejected by the
    developer: the group would begin to open every new tab in a new temporary container, and the user did not choose this for it. For the
    lists of the catching and of the exclusions this record does not suit: the dialog of a group does not offer it there, and the catching
    ([getCatchedForTab](/addon/src/js/groups.js#L1261)) compares with the real id of a tab.

12. **Everyone who creates a tab in a group passes the settings of the group; the sync does not, on purpose.**
    [create](/addon/src/js/tabs.js#L563) asks the rule "the container of a tab in a group" by three keys of the group that lie in the tab
    itself next to `groupId` (`assignGroupKeysForNew` in [tabs.js](/addon/src/js/tabs.js)). The design assumed that everyone who creates a
    tab in a group puts them there. Two places set only `groupId`, and the tab was born past the rule:
    - [createTempActiveTab](/addon/src/js/tabs.js#L1185), the stand-in tab of a group that became empty. A run on the stub before the edit
      (`sandbox/container-hunt/live/probe.test.js`, the test G): the group has the container `Work`, the stand-in is created without a
      container; at the first navigation it is closed and opened anew in `Work`;
    - the sync in [cloud.js](/addon/src/js/sync/cloud/cloud.js): a tab of the cloud without a container in a group with `Work` was created
      without a container, and the same data through a restore gave `Work`. When the user opened it, and the cloud changed in this time,
      there became two tabs, on the device and in the cloud (`sandbox/container-hunt/data/sync.test.js`, S2 and S3).

    Now `createTempActiveTab` passes the settings, as the rest do: it reads the group of the window from the storage and puts its settings
    into the stand-in. There is no group under the id of the window — the stand-in is created without a group.

    A third such place was found after the edit: the help page about a conflict of containers, which a click on the notification opens
    ([background.js](/addon/src/background.js)). This is not a call but a description of a call of `Tabs.create` in the notification, and it
    had only `groupId`. Now the description has the settings of the group, as they were when the notification was shown. The stub does not
    model a request of another extension, there is no test of this place. There are no other places: the calls of `Tabs.create` and
    `createMultiple`, the descriptions of calls of the module `tabs` and all the places where a tab is given `groupId` were checked.

    **The sync does not pass the settings of the group: a tab from the cloud is created in the container the cloud names (No. 104).** At
    first the sync too gave the new tabs the settings of the group. A prototype on one device showed one upload and rest
    (`sandbox/n97-proto/sync.test.js`). On two devices this gives an endless growth of copies when the original tab is in use
    (`sandbox/agents-2/two-devices.test.js`):
    1. the device B holds open a tab without a container in a group with `Work`; it is in the gist without a container;
    2. the device A creates it in `Work` and by the next sync uploads it with `Work`;
    3. B compares the tabs by the address and the container: this is another tab. B creates a copy in `Work`, does not close its own, as it
       is in use, and brings it back into the gist;
    4. A creates the tab without a container from the gist, again in `Work`, and so every round. Over four rounds five tabs on B, four on A,
       the gist is uploaded at every sync.

    The option of the group "change the container if it is another one" does not affect this: with it the growth is the same (the same probe,
    `OPTION=on`). The rule takes an open tab only at its next request, and before it the tab stands in the former container. The runs were
    made before decision 20: then the rule moved an open tab without a container with the option off too.

    The cause is common: a device that created a tab not where the cloud had named it uploads this divergence itself. So the sync creates a
    tab as it is. In the same scene: one tab per device, no uploads. If the user opens the tab on A and the rule moves it into `Work`, each
    device gets one copy, and from there on the syncs move nothing (the same probe, `SCENE=opened`, on the copy of the code
    `sandbox/agents-2/src-before97/`). This copy is removed by decisions 20 and 22: a group with the option off no longer moves an open tab,
    and for a group with the option on the cloud names the tab by the container of the group at once.

    The alternative — pass the settings only to a group with the option on (the developer) — is rejected by the run above.

    The migration entry "6" calls `createTempActiveTab` while the storage has groups of the former format. Such a group may have no container
    keys, and the rule answers "no container" (by the code); the stand-in gets the former id of the group, as before, and the migration
    converts it together with the other tabs.

    The check in `create`, "`groupId` without the settings of the group is an error", is not put in: two places hinder it, they are written as
    a finding in `proposal.md`. Another check stands in the rule itself: a group without one of the three settings is an error (decision 26).

    What `create` asks about a tab is in decisions 20 and 21: there are two questions about the container, and the one who creates says whether
    the tab is new.

13. **The conflict page loads the address in its own tab when the target is the record `temporary-container`.**
    The design assumed that `destCookieStoreId` in the address of the page is an id of a container of the browser. For a group that opens tabs
    in a temporary container the rule answers with the record `temporary-container`: a real container appears only inside
    [create](/addon/src/js/tabs.js#L563), and the background builds the address of the page before that
    ([background.js](/addon/src/background.js)). The page [open-in-container.js](/addon/src/help/open-in-container.js) worked with the browser
    directly and handed the record to `browser.tabs.create`. The browser refuses: a window with an error and a disabled button. There are three
    ways: the button "Open in…" and two automatic ones, when the other extension was turned off and when the second container is gone. The refusal
    is measured for a removed container ([BEHAVIOR-CREATE-TABS.md](/docs/BEHAVIOR-CREATE-TABS.md) §60), for the string `temporary-container`
    itself it is not.

    There is nothing to create here: the page itself the background opens with `cookieStoreId: temporary-container`, and `create` makes a real
    temporary container for it. The page is already where the address has to be opened.

    Now `openTab` loads the address in its own tab also when the target is the record `temporary-container` (the developer's condition). The target
    is this record only as the container of the group, and for such a group the page is always open in a real temporary container. The page does not
    need to know whether its own container is a temporary one.

    The rest on the page is as it was: for a container of the browser it asks the browser at every check, so it notices a container removed while it
    is open. The temporary container is named by the default translation and has no icon, as before: this is accepted.

    Alternatives:
    - the page takes the containers from the module [containers.js](/addon/src/js/containers.js) — so it was made at first and removed (No. 105). A
      page in a container does not get the updates of the background: it has a `BroadcastChannel` of its own
      ([BEHAVIOR-CREATE-TABS.md](/docs/BEHAVIOR-CREATE-TABS.md) §19). Its list stayed as it was at the opening, and it did not notice a removed
      container;
    - the same module with `?add-listeners` — rejected: such an instance does the work of the background. The page would itself rename the temporary
      containers at a change of the title, show a second notification and send the events of the containers, and a page without a container would send
      them into the common channel, where the background and all the pages would get each event twice;
    - the page asks the background to create the tab (the hypothesis of the record of the bug) — rejected: the background would create a second
      temporary container, and the one the page is open in would stay empty until the next start;
    - the background itself creates a temporary container before the page and puts its real id into the address — rejected by the developer.

    This cannot be checked on the stub: the page works with the DOM. The scenario of the spec is for a check by hand.

14. **The conflict page offers only what the rule of the container will carry out.**
    The design assumed that the button "Open in the other container" and the box "Exclude the container for the group" always work. The rule
    [getCookieStoreIdForNew](/addon/src/js/tabs.js#L2076) reads the exclusions only of a group with the option "change the container if it is another
    one" on, and a tab the page opened in the other container it takes back, as any tab of the group. A run on the stub before the edit
    (`sandbox/container-hunt/live/probe.test.js`, the test B; the probe repeats the calls of the page), a group with the container `Work`, a tab
    without a container:
    - the option is off, the box is ticked: the exclusion is written into the group, the tab is in `Work` all the same; the exclusion is not seen, the
      list in the settings of the group is shown only with the option on;
    - the option is on, the box is ticked: the tab stays without a container;
    - the option is on, the box is not ticked: the tab is in `Work` at once.

    Now on the [page](/addon/src/help/open-in-container.js):
    - the box "Exclude…" is shown only for a group with the option on;
    - the button "Open in the other container" is active only with this box ticked; the button of the container of the group, as before, is inactive
      while the box is ticked.

    For a group with the option off the page has one way left, the container of the group, and the box "ignore the extension until the browser is
    closed". The rule, the background and the data of the groups do not change. The exclusions the page has already written into groups with the option
    off stay: they will begin to work if the option is turned on, and then they are seen in the settings of the group.

    What to offer the page decides at every check, not once at the opening. At first the decision was taken at the end of the load of the page, and the
    review found that the option of the group changes while the page is open: turned on — there is no box until a reload; turned off — the box stayed, and
    the exclusion was written in vain again. The page rereads the group at every check as it is ([isDepsOk](/addon/src/help/open-in-container.js#L73)),
    together with the containers: now by the same group it shows the box and the buttons
    ([offerExclusion](/addon/src/help/open-in-container.js#L33)). A button the page disabled after an error of the opening is enabled again at the next
    check; before, a click on the box enabled it the same way.

    Decision 20 does not change this. For a group with the option off the dispute with another extension is about a new tab without a container: the group
    still sends it into its container. A tab the page creates itself the add-on sees as a new tab of the browser, so it too would go into the container of
    the group.

    The alternative — read the exclusion "no container" with the option off too — is rejected: with the option off the group sends into its container only
    new tabs without a container, and with such an exclusion not a single tab would get the container of the group.

    It cannot be checked on the stub, the scenarios of the spec are for a check by hand.

15. **A new look of a container is a change of its groups.**
    The design assumed that the look of the container of a group changes only together with the keys of the group, and the event of the groups `updated`
    tells of them. Now it is possible that a container was renamed or recolored: the keys of the group are the same, there is no event. The module of
    groups listened only to a change of the name and redrew the button of the add-on and the menu. Of the rest who show a container not all learned:
    - to the plugin "Create new tab", which draws on its button the name, the icon and the color of the container of the group,
      [external.js](/addon/src/js/external.js) writes only at an event of the groups. A run on the stub before the edit
      (`sandbox/container-hunt/live/probe.test.js`, the test E): after a renaming and a recoloring nothing came to the plugin. The same at a change of the
      title of the temporary container;
    - the open popup, manager and sidebar updated the container only of the open tabs of groups
      ([tab-groups.mixin.js](/addon/src/js/mixins/tab-groups.mixin.js), `onChangedContainers`); the tabs without a group and the tabs of the archives were
      left with the former look (by the code).

    Now:
    - at any change of the look of a container and at a change of the title of the temporary one the module of groups does for every group with this
      container the same as after the removal of a container: tells of the event `updated` with the container keys as they are and redraws the button and the
      menu. This is one function, `updateContainerLook` in [groups.js](/addon/src/js/groups.js), the cleaning of removed containers calls it too. By the
      event a plugin gets `group-updated` with the container as it is now;
    - a page updates the container of all the tabs it shows. The tabs of the archives on a page are frozen, so new objects are created for them.

    [redraw](/addon/src/js/groups.js#L1270) does not send the event: [update](/addon/src/js/groups.js#L767) calls it too, and tells of its event itself.

    The test of the plugin is not written by the developer's decision: the tests of the plugins are a separate work. The event of the groups is checked by
    two scenarios of the spec `containers`, the pages by a scenario for a check by hand.

16. **Of the containers of one look the sync takes the first one, as the restore.**
    The containers of a device with one name, color and icon are one container to a backup and to the cloud: so it is meant
    ([DESIGN-CLOUD-UPLOAD.md](/docs/DESIGN-CLOUD-UPLOAD.md) §5). When the data comes back, one of them has to be chosen.
    [findExistOrCreateSimilar](/addon/src/js/containers.js#L328) goes through the containers in order and takes the first one.
    [syncContainers](/addon/src/js/sync/cloud/cloud.js#L1197) built the reverse map "label → id" by turning all the pairs over at once, and with one label the
    last one was left. A run on the stub before the edit (`sandbox/container-hunt/data/sync.test.js`, S1): the containers 6 and 7 are equal, the group opens
    tabs in 6; after a sync with a change from the cloud the group names 7, the new tab is created in 7.

    Now both reverse maps, of the device and of the cloud, are built by one function, [getUnMap](/addon/src/js/sync/cloud/cloud.js#L1187): a label gets the
    first id that got it. For the map of the cloud this changes nothing: two containers of the cloud get one label only when their descriptions match whole, and
    by this map the description itself is taken.

    "The first" is by the order in which the browser gave the containers when the add-on read them. The user can reorder the containers in the settings of the
    browser, and the browser sends no event about it (checked by the developer in the browser). While the add-on works, the order in its memory is the former
    one; after the next start another one can become the first.

    Alternatives:
    - take the container with the least number in the id — rejected by the developer: a container may have no number, and so the order the user has set is
      rejected;
    - reread the list of containers, so that the order is the present one — rejected by the developer: there is no event of the reordering, and the choice would
      change between a restore and the next sync.

17. **The open dialog of a group cleans its copy together with the storage.**
    The design assumed that the copy of the group the dialog works with ([edit-group.vue](/addon/src/components/edit-group.vue)) is true while it is open. Now it
    is possible that a container the copy names was removed or renamed into a temporary one: the storage is cleaned
    ([replaceGoneContainersInStorage](/addon/src/js/groups.js#L1217)), and the copy is not. The dialog at a change of the containers updated only the list to choose
    from.

    What came of this (by the code):
    - the dialog of the default group counts the changes from a clean group, and `saveDefaultGroup`
      ([default-group.mixin.js](/addon/src/js/mixins/default-group.mixin.js)) writes `defaultGroupProps` whole: the removed id came back into the settings, and new
      groups were created with it;
    - for an ordinary group the lists of the catching and of the exclusions came back, if they were edited in this dialog, and a container chosen in the dialog and
      removed before the save.

    Now at the same event at which the dialog updates the list of containers it cleans its copy too, by the same function that cleans the storage,
    [replaceGoneContainers](/addon/src/js/groups.js#L1167). The dialog shows what lies in the storage, and saves what it shows.

    Together with the copy the snapshot the dialog compares it with at the save is cleaned too. The snapshot is the storage without the user's edits: the storage was
    cleaned, the snapshot is cleaned the same way. At first only the copy was cleaned, and the review found a mistake: a key the user did not touch diverged from the
    snapshot, went into the save and overwrote what the group had got while the dialog was open. Example: `Work` is removed, the group was given `Shop` in another
    dialog, the user changed the title — the save brought "no container" back (the probe repeats the calls of the dialog:
    `sandbox/review-container-bugs/dialog-snapshot.test.js`).

    For the same reason the rule of the dialog "the container of the group does not stand among its exclusions" works at the user's choice in the list
    ([onNewTabContainerChanged](/addon/src/components/edit-group.vue#L213)), not at any change of the value. Before, a watcher carried it out: it fired at the cleaning
    too, removed "no container" from the exclusions of the copy, and this key too went into the save untouched. Now the exclusions of the copy after the cleaning are
    the same as in the storage.

    A save pressed while the event of the removal is still on its way to the page is closed by decision 19.

    It cannot be checked on the stub: the dialog is a Vue component. The scenario of the spec is for a check by hand.

18. **The dialog of the default group saves only the changed keys, through the background.**
    The design assumed that `defaultGroupProps` does not change while the dialog of the default group is open. The dialog compared its copy with a clean group, the
    result was the whole new value of the setting, and `saveDefaultGroup` wrote it whole from the page. Now it is known that the setting changes in this time: it is
    cleaned by the removal of a container (No. 106), a removed group leaves it ([removeRefs](/addon/src/js/groups.js#L633)), a sync brings it. All of this the save of
    the dialog overwrote.

    Now the default group is saved the same way as an ordinary one:
    - the dialog ([edit-group.vue](/addon/src/components/edit-group.vue)) compares the copy with the snapshot of the opening and hands over only the keys the user
      touched. It has no special branch for the default group;
    - [saveDefaultGroup](/addon/src/js/mixins/default-group.mixin.js#L17) asks the background, and does not write the setting itself;
    - a new [updateDefault](/addon/src/js/groups.js#L833), a pair to [update](/addon/src/js/groups.js#L767): reads the setting right before the write, lays the keys
      over, removes from them those that match a clean group and saves.

    "The setting keeps only the differences from a clean group" is now in one place, [removeCleanGroupProps](/addon/src/js/groups.js#L851): it is called by
    `updateDefault` with the keys of the dialog and by [replaceGoneContainersInDefaultGroup](/addon/src/js/groups.js#L1228) with the three container keys, where this
    loop was written before.

    `updateDefault` works in a turn of the queue of groups. In the background `defaultGroupProps` is also read, changed and written by the removal of a group, the
    cleaning of containers and the sync, all inside a turn of this queue, and `Settings.save` puts the value into memory only after the write into the storage. Without
    the queue one of two saves in a row is left: checked by the test "Two saves one after another", which is red without the turn of the queue.

    What changes for the user:
    - a save of the dialog without a single edit writes nothing; before, it rewrote the setting;
    - a key changed both in the dialog and outside gets the value of the dialog, as for an ordinary group.

    "Without a single edit it writes nothing" demands that the copy differ from the snapshot only by the user's edits. One place broke this, from 5.3.1 on
    (`v5.3.1:addon/src/components/edit-group.vue`): without the permission for bookmarks the dialog at the opening itself set `exportToBookmarks: false` in the copy, so
    that the box was unticked. A clean group holds `true`, so any save of the dialog, of a group and of the default group, wrote `false`. Now the dialog does not touch
    the copy: the box is shown ticked when the key is on and there is the permission, and only a click changes the key
    ([setExportToBookmarks](/addon/src/components/edit-group.vue#L271)). A refusal of the permission leaves the key as it was. `true` without the permission is harmless
    in the data: everyone who exports asks for the permission itself ([bookmarks.js](/addon/src/js/bookmarks.js)). The groups that have already got `false` this way stay
    with it: they cannot be told from the user's choice.

    The alternative — take the snapshot after the replacement — is rejected: to tick and untick the box in one dialog means to send nothing, the data is left with
    `true`, and the permission is granted by this moment.

    This is wider than containers; brought into this change by the developer's decision.

19. **What a save of a group brings is cleaned where it is written.**
    The design assumed that only live references come into the save of a group. The dialog saves what it held from the moment of the opening, and can send a container or
    a group that is already gone. The developer's check after decision 18: in the open dialog of the default group a group for the tabs no rule caught
    (`moveToGroupIfNoneCatchTabRules`) is chosen, this group is removed, the dialog is saved — a reference to a removed group is written. So passed also a container
    removed in those milliseconds while the event is on its way to the page (decision 17).

    For the containers there was a common cleaning, [replaceGoneContainers](/addon/src/js/groups.js#L1206), but at a save no one called it. For a reference to a group
    there was no common function, only separate pieces: `removeRefs` at the removal of a group and a loop of its own in
    [restoreBackup](/addon/src/background.js#L1252), which looked at the restored groups and skipped the default group (No. 79 in `BUGS.md`).

    Now:
    - a new [replaceGoneGroups](/addon/src/js/groups.js#L1250), a twin of `replaceGoneContainers`: a key that names a group that is gone loses it. For the setting of the
      default group — [replaceGoneGroupsInDefaultGroup](/addon/src/js/groups.js#L1262), as with the containers;
    - [update](/addon/src/js/groups.js#L767) cleans the sent keys by both functions before it lays them over the group, and
      [updateDefault](/addon/src/js/groups.js#L837) the setting after they are laid over. Both work in a turn of the queue of groups: the containers and groups at this
      moment are those there are. The event `updated` carries the keys as they are written;
    - `restoreBackup` calls the same function for the restored groups and for the restored default group: a group that is neither in the add-on nor among the restored ones
      leaves them. This closes No. 79.

    The rule stands at the owner of the data, at the moment of the write, not in the dialog. The cleaning of the copy in the dialog of decision 17 stays only for the show:
    the field of the container shows "No container", not emptiness. For a removed group the dialog has no such cleaning: the field of the choice stays empty, "do not move"
    is saved.

    `removeRefs` is not touched: it removes one named group from all the rest, this is another pass.

    Price: `updateDefault` reads the groups from the storage, one read per save of the default group.

    The alternative — the dialog subscribes to the events of the groups, rereads the list and resets the choice itself — is rejected by the developer: it has to be fixed at
    the write, not in one of those who write. The list itself Vue does not reset: the value of a `<select>` whose option is gone stays the former one (by the local copy of
    Vue, [vue.runtime.esm.js](/addon/src/js/vue.runtime.esm.js)).

20. **The add-on tells a new tab from an open one: there are two questions about the container (No. 107).**
    The design assumed that a tab without a container in a group with a container is new, and has not been given the container of the group yet.
    Now it is possible that it is a long-standing one: opened before the group was given a container, come from the cloud, from a backup, from
    an archive, opened by a link from a page without a container. The rule was one,
    [getCookieStoreIdForNew](/addon/src/js/tabs.js#L2076), and it was asked both about a new tab and about an open one. For a new one it is
    right: a tab without a container gets the container of the group. An open tab without a container it sent there too, also with the option
    "change the container if it is another one" off.

    Now there are two questions, each with a function of its own in [tabs.js](/addon/src/js/tabs.js):
    - a new `getCookieStoreIdForExisting` (decision 21) — whether an open tab may stay in its container: it gives the container of the tab when
      it may, and the container of the group when it may not;
    - [getCookieStoreIdForNew](/addon/src/js/tabs.js#L2076) — which container a new tab must have.

    A request of a tab and a move into a group ask both questions through one new `getCookieStoreIdForReopen`: it gets the tab and the word
    whether it is new, and gives the container the tab has to stand in. About a new tab it asks `getCookieStoreIdForNew`, about an open one with
    an address of the web `getCookieStoreIdForExisting`, and an open tab of another address it leaves in its container.

    | The tab stands | An open one may stay | A new one gets |
    | - | - | - |
    | in the container of the group | yes | the container of the group |
    | in a temporary container | yes | the same temporary one |
    | without a container, the option is off | yes | the container of the group |
    | without a container, the option is on | no; yes, when "no container" is among the exclusions | the container of the group; stays without a container when it is among the exclusions |
    | in another container, the option is off | yes | the same container |
    | in another container, the option is on | no; yes, when it is among the exclusions | the container of the group; the same one, when it is among the exclusions |

    The functions diverge in one row, "without a container" with the option off: for a new tab this is "the container is not chosen yet", for an
    open one it is the container it lives in. `getCookieStoreIdForNew` answers the same as it did before this decision. When an open tab may not
    stay, `getCookieStoreIdForNew` always answers "the container of the group".

    A new tab without a container stays without a container in a group that has excluded "no container" (the developer). This exclusion is set by
    the conflict page too (decision 14), when the user chooses "open without a container and exclude": the other extension creates a tab without
    a container, to the add-on it is new, and the group does not touch it any more. If a new tab got the container of the group here too, the
    dispute with the extension would begin anew.

    A tab of a removed container, as before, is a tab of another container, and an exclusion that names a removed container does not work (decision
    8).

    **A group decides only for a tab with an address of the web.** A group can move an open tab only when the add-on sees its load, and the
    handler of requests sees only the addresses `http` and `https` ([BEHAVIOR-CREATE-TABS.md](/docs/BEHAVIOR-CREATE-TABS.md) §21). Before, the
    rule answered "the container of the group" to a tab of any address: a page of an extension without a container, in a group with the option on,
    was recreated in the container of the group at a move into the group and was created in it from a backup, and would have gone into the gist
    under it, though on its own device it would have stayed without a container for ever. Now (the developer):

    | The address of the tab | An open tab: a request, a move into a group | The creation of a saved tab and the cloud |
    | - | - | - |
    | `http`, `https` and the source code of such a page, `view-source:http…` | the question about an open tab, the table above | the same |
    | `about:blank`, `about:newtab`, `about:home` | stays | its own container |
    | the other `about:` | stays | without a container |
    | `data:`, `file:`, a page of an extension, any other | stays | its own container |

    - The pages of the browser (`about:`) have to live without a container: in a container they may work badly. The add-on cannot recreate an open
      tab of this kind, the browser refuses these addresses to an extension (§16), so "without a container" works where a tab is created or
      named: in the place of a saved tab the add-on opens its stub page, and it opens without a container; into the gist the tab goes without a
      container.
    - The empty pages stand apart: a new tab of the add-on, created in the container of the group and still empty, would be left without it in the
      gist.
    - A tab of the source code of a page of the web is a tab of this page, there is no special case for it (the developer). The handler gets its
      request with the address without `view-source:` (§21), so at a request a group that reopens it recreates it as an ordinary page, as before.
      At a move into a group, from a backup, from an archive and from the cloud it stays a tab of source code, in the container the group gives
      it.
    - A tab in reader mode is judged by the address of the page it reads ([getPageUrl](/addon/src/js/tabs.js#L2131)); a stub page of the add-on by
      the address it holds.

    The exceptions are written in one place, in the core of the question about an open tab (decision 22): it is used by the request, the move, the
    creation, the cleaning of removed containers and the sync. The core checks the address by two new functions in
    [utils.js](/addon/src/js/utils.js), next to [isUrlAllowToCreate](/addon/src/js/utils.js#L198) and after its model: `isWebUrl` — an address
    `http` or `https` and the source code of such a page, `view-source:http…`; `isBrowserPageUrl` — a page of the browser, but for the empty ones.
    From here on "an address of the web" is one `isWebUrl` answers "yes" about.

    The two columns of the table are two entries into this core:
    - `getCookieStoreIdForReopen`, the question about an open tab at a request and at a move: a tab with an address that is not of the web it always
      leaves in its container, a page of the browser in a container too;
    - `getCookieStoreIdForExisting` (decision 21), the container of a tab that is created, saved or uploaded: to a tab with an address that is not of
      the web it gives its container, to a page of the browser "no container".

    The question about a new tab, `getCookieStoreIdForNew`, does not look at the address: it is asked when the add-on creates a new tab and when a new
    tab of the browser makes a request into the web.

    **Which tab is new.**
    - A tab the add-on creates as a new tab of a group (decision 21). It has no mark: it is born in the right container at once.
    - A tab the browser created and that got the mark "new". The mark is given to a tab for which in the event `tabs.onCreated` all of this is true at
      once, and whose session has no group:

      | No. | The condition | Whom it cuts off | Why such a tab is an open one |
      | - | - | - | - |
      | 1 | the add-on has finished its start | a tab created while the add-on was starting | its event lay in store and came with the snapshot of the moment of the birth: what the tab has managed to load the add-on does not know |
      | 2 | there is no opener | a tab opened by a page | the browser has already given it the container of this page (the developer: so the browser does, and the user is used to this) |
      | 3 | there is no container | a tab created in a container | about a tab in a container both questions answer the same (the table above), the mark changes nothing for it, and a read of the session costs a call of the browser |
      | 4 | the address is not of the web | a tab born with its address: created unloaded, a background tab of a window that came back | it already has a page of the web |
      | 5 | it is not pinned | a pinned tab | pinned tabs are outside the logic of the add-on |
      | — | the session has no group | a tab the browser brought back after a closing | it was a tab of a group |

    Any other tab is an open one. The facts of the browser this stands on:
    - a tab opened by a page through `window.open` and by a middle click on a link stands in the container of this page already in `tabs.onCreated` and
      names its tab as the opener; a Ctrl+T tab is without a container and without an opener, also when the active tab stands in a container
      (R21.06–R21.08, Firefox 163; [BEHAVIOR-CREATE-TABS.md](/docs/BEHAVIOR-CREATE-TABS.md) §76,
      [BEHAVIOR-OPENER.md](/docs/BEHAVIOR-OPENER.md) §22);
    - a tab has `openerTabId` only when its opener stands in the same window (MDN, `tabs.Tab`): the tab of a new window has no opener;
    - the value of the session of a tab comes back together with it and is readable already in `tabs.onCreated` (`BEHAVIOR-CREATE-TABS.md` §29), and a tab
      that came back has no opener (`BEHAVIOR-OPENER.md` §15, §16);
    - `tabs.onCreated` comes before the first request of a new tab (`BEHAVIOR-CREATE-TABS.md` §23) and before any event of it with an address. One event is
      measured before it: `{pinned: true}` of a pinned active tab of a window that came back (§59);
    - for a created tab the event with the address comes 19–36 ms after `tabs.onCreated`, and the end of the load in 42–82 ms, when no one holds the request
      (R21.01, R21.03; §23). While the handler holds the request, the tab stands on `about:blank`, and the address comes only after the request is let go
      (R21.02; §23, §24);
    - the answer of `tabs.create` comes in the same millisecond as `tabs.onCreated` (§23): at the moment of the event the add-on does not know yet that it
      created the tab itself;
    - a tab created unloaded and a background tab of a window that came back carry their address already in `tabs.onCreated` (§27, §46, §65); the active tab
      of a window that came back is born on `about:blank` (§27, §28);
    - while an event has no handler, all the `tabs.onCreated` pile up and come to the handler with the snapshot of the moment of the birth, and of
      `tabs.onUpdated` the last one is left ([DESIGN-LISTENERS.md](/docs/DESIGN-LISTENERS.md) §2). The background puts the handlers on at the end of the
      start ([addEvents](/addon/src/background.js#L393)).

    A tab of the browser is new until a page of the web has loaded in it. What the tab shows before that does not matter to the add-on: an empty page, a page
    of the browser or a page of an extension that has replaced the new tab page. So a new tab is defined by the same notion as a tab a group decides for, and
    the rule holds no list of "empty" addresses: what to show in a new tab is decided by the browser and the extensions.

    **Where the mark is set, taken off and read.** The mark is a set of the ids of tabs in the memory of the background: a variable of the module
    [tabs.js](/addon/src/js/tabs.js) `markedFreshIds`, next to `pendingOnCreatedById`. The background has one instance of the module, so the shared state of the
    modules ([DESIGN-MODULES.md](/docs/DESIGN-MODULES.md) §2) is not needed for it. There are five places, there are no others: one sets, three take off, one
    reads.

    In the code a tab with the mark is called `fresh`, not `new` (the developer): `new` in the module is a new tab of a group, the one `newTabContainer` and
    `getCookieStoreIdForNew` are for, and one word does not name two entities. Hence `markFreshAndLoadGroup`, `isFresh`, `isFreshTab` and the key of the move
    `freshTabIds`. For the same reason a record of a list that [createMultiple](/addon/src/js/tabs.js#L754) has to create is marked by the key `missing`, not
    `new`: this is a saved tab, it comes with a container of its own.

    1. **Set by [onCreated](/addon/src/js/tabs.js#L167), synchronously.** Right after the line `pendingOnCreatedById.set(tabId, promise)` and before the call of
       `processCreated` it calls a new function `markFreshAndLoadGroup(tab)` of the same file. It checks the five conditions of the table by the object of the tab
       from the event:
       - `mainStorage.inited` — the label of the end of the start, the background sets it ([background.js](/addon/src/background.js), `storage.inited = true` after
         `addEvents`); `mainStorage` is in `tabs.js` already;
       - `tab.openerTabId === undefined`;
       - `Containers.isDefault(tab.cookieStoreId)`;
       - the address of the page of the tab is not of the web: `Utils.isWebUrl` about [getPageUrl](/addon/src/js/tabs.js#L2131)`(tab.url)` answers "no".
         `getPageUrl` is needed for the reader mode: such a tab is judged by the page it reads;
       - `tab.pinned` is not set.

       When all five are true, `markFreshAndLoadGroup` puts the id into the set and at once, without waiting, begins the read of the group from the session: a new
       `Cache.loadTabGroup(id)` in [cache.js](/addon/src/js/cache.js), a twin of [loadTabSubGroupId](/addon/src/js/cache.js#L252) — one line,
       [loadValue](/addon/src/js/cache.js#L192) with the key `GROUP_KEY`. A `.catch(logger.catchSilent(…))` is hung on the promise at once: the tab could have been
       closed, and the browser will refuse the read. `markFreshAndLoadGroup` gives this promise, `onCreated` passes it to `processCreated` as the second argument.
       For a tab that did not pass the conditions the session is not read: `markFreshAndLoadGroup` gives `undefined`.

       Why in the event and not in `processCreated`:
       - `processCreated` begins with a wait of 50 ms. When no one holds the request, the event with the address comes in 19–36 ms, before the mark, and it has
         nothing to take off: the mark is left on a tab with a loaded page. Later the group is given a container, F5 — and the tab is recreated in it: this is No.
         107;
       - `tabs.onCreated` comes before any event of the tab with an address, so a mark set in the event itself always stands before it is taken off;
       - the snapshot of the event is true at this moment: the tab has only just been born.

       Why the read of the session begins here too: the operations of the cache on one key go in turn ([DESIGN-QUEUES.md](/docs/DESIGN-QUEUES.md) §2), and
       [wait](/addon/src/js/queue.js#L23) takes the place in the queue synchronously. The read stands before any write of a group to this tab the add-on will make
       later: before `Cache.setTabGroup` in `processCreated` and before the write in [apply](/addon/src/js/groups.js#L63), when an empty group is opened in a new
       window.

    2. **Taken off after the wait by [processCreated](/addon/src/js/tabs.js#L187).** Right after the line
       `const skipCreated = skip.created.delete(tab.id)` it waits for the promise of `markFreshAndLoadGroup` and takes the mark off when `skipCreated` is set or the
       session has a group. The block stands before the exits by `skip.removed` and by `skipTrackingWindows`: the tab of a new window exits by the second one and has to
       be examined before it.
       - Why the mark is a preliminary one at first: at the moment of the event the add-on does not know two things. `skip.created` is set after the answer of
         `browser.tabs.create` ([create](/addon/src/js/tabs.js#L563)), and the answer comes in the same millisecond as the event; the read of the session takes 6–7
         ms.
       - There is no separate value "not decided yet": only a request reads the mark, and it waits for the end of `processCreated` (`Tabs.waitOnCreated`) and sees the
         outcome.
       - Not all the calls of `Tabs.create` set `skip.created`: six places call it with `skipTrackingCreated: false`. Four create a tab in a temporary container, it does
         not pass condition 3. The welcome page and the help page of the notification of a conflict pass the conditions as tabs of the browser; there is no harm: a page
         of the add-on is not a page of the web, and the help page is created in the container the rule has already answered.

    3. **Taken off by a load by [onUpdated](/addon/src/js/tabs.js#L271), in its first line.** Before the check of `skip.removed` and before any exit: when the address of
       the page of the tab is of the web (`Utils.isWebUrl` about `getPageUrl(tab.url)`), the id leaves the set. The argument `tab` is looked at, the new state of the tab,
       not `changeInfo`: the mark is taken off by any event of a tab that shows a page of the web.
       - Why in the first line: the add-on always gets the event, whether it listens to the requests or not, and for a tab whose events it skips (`skip.tracking`,
         `skipTrackingWindows`) too. Lower in the function stand exits and a wait of 70 ms.
       - Why the address and not `{status: complete}`: between the address and the end of the load the tab already shows the site, on a heavy page for seconds. A click on
         a link at this time is a request of an open tab, not of a new one.

    4. **Taken off by a closing by [onRemoved](/addon/src/js/tabs.js#L416), in its first line.** Otherwise the id would stay in the set until a restart of the add-on.

    5. **Read by [onBeforeTabRequest](/addon/src/background.js#L105).** In one line right after `await Tabs.waitOnCreated(tabId)`: a new `Tabs.isFresh(tabId)`, an export of
       `tabs.js`. The answer is put into a constant and serves both places of the handler where the container is decided (below, "Where which question"). A request does not
       take the mark off.
       - Why after `waitOnCreated`: before it the mark can be a preliminary one.
       - Why a request does not take it off: between a request and the event with the address the tab is still empty. Only a second request of the same tab can read the mark in
         this gap: a step of a redirect (`BEHAVIOR-CREATE-TABS.md` §25) or a new address typed before the end of the load. In both cases the tab is still new. A mark taken off
         at the first request breaks this case: the first address was not caught by any rule, the address after the redirect was caught by another group — the tab would come
         there as an open one and be left without its container. And a request after which nothing loaded (`removeTabRequestedUrl` in [cache.js](/addon/src/js/cache.js),
         [DESIGN-CACHE.md](/docs/DESIGN-CACHE.md) §2) leaves the tab empty, that is, new.

    A tab that never had a page of the web stays new until it is closed. The mark lives in memory: after a restart of the add-on there are no new tabs.

    What comes out on each way a tab appears by:

    | The tab | The mark |
    | - | - |
    | the add-on created it through `Tabs.create`: a new tab of a group, a saved tab, a copy of an open one | in a container it is not set; without a container it is set and is taken off by `skip.created` |
    | the add-on created it in a temporary container: the menu and the hotkey | is not set |
    | a page of the add-on opened past `Tabs.create` (the options, the manager, the welcome page), a tab the conflict page created (decision 14) | is set; lives until the first page of the web |
    | the tab of a new window: the user, `Windows.create` of the add-on | is set, outlives the skip of the window in `processCreated`; the first site goes into the container of the group of the window; a tab that is alone in its window gets the group of the window too (decision 24) |
    | Ctrl+T | is set; the first request reads "new" |
    | opened by a page: `window.open`, a middle click on a link | is not set: there is an opener |
    | brought back by the browser: a tab, a window | for the active one it is set and is taken off by the group in the session; for the other tabs of a window it is not set: they are born with an address |
    | another extension, `tabs.create` with an address | is set; a request reads "new", and when no one needs the requests, the event with the address takes it off in 19–36 ms |
    | born unloaded on an address of the web | is not set |
    | moved from another window | there is no event of the creation, the mark stays with the id |
    | created while the add-on was starting; was there before the start | is not set |

    **Where which question.**
    - A request of a tab ([onBeforeTabRequest](/addon/src/background.js#L105)): a new tab gets the answer of `getCookieStoreIdForNew`; any other one stays in its container when it
      may, and when it may not, it is recreated in the container of the group. So in both places of the handler: for the group of the tab itself and for the group whose rule caught
      the tab, where it decides whether the tab will have to be recreated. Only a request reads the mark, once, right after `Tabs.waitOnCreated` (`Tabs.isFresh`, above), and does not
      take it off.
    - The move of a tab into a group ([recreateTabsForContainer](/addon/src/js/tabs.js#L1499)) asks the question about an open tab and does not read the mark. A tab with the mark
      shows an address that is not of the web, and such a tab the move does not touch: an empty new tab and a tab with a page of an extension enter the group as they are and get its
      container at the first request. One tab can be new to the move: the one a rule of another group caught at the first request. The request hands it to the move with the answer
      "new" already, and the move asks `getCookieStoreIdForNew` about it: by the moment of the move the page could have loaded, and there is no mark any more. The answer goes by a new
      key of `params` of [move](/addon/src/js/tabs.js), `freshTabIds`: a set of the ids of the tabs being moved that the move counts as new. About them it asks the question about a new
      tab, about the rest the one about an open one. The key is first entered into the dictionary ([DESIGN-PARAMS.md](/docs/DESIGN-PARAMS.md) §2).

      A set and not a flag for the whole call: a request puts a caught tab into a batch ([moveTabsBatch](/addon/src/background.js#L72)), the batch gathers the tabs of one group for
      100 ms and calls `move` once for all. One batch can have a new tab and an open one: with a flag the open one would be recreated in the container of the group, as in No. 107. The
      batch keeps for each tab whether it is new, as [reopenTabsBatch](/addon/src/background.js#L78) keeps its values, and puts the set together of this.

      The ready key `auto` does not suit this: every move by a catch rule has it, and a long-standing tab caught by a rule would get the container of the group.
    - A request and a move ask through `getCookieStoreIdForReopen` (above): a request hands it the answer of `Tabs.isFresh`, a move whether the id of the tab is in `freshTabIds`.
    - The creation of a tab ([create](/addon/src/js/tabs.js#L563)): decision 21.
    - The menu "new tab in a container…" ([context-menu-tab-new.vue](/addon/src/components/context-menu-tab-new.vue)) held a condition of its own of which containers to offer. Now it
      asks `getCookieStoreIdForNew` about a new tab in each container and offers those in which it will stay.

    What comes out for the group `Work`:

    | The tab | The option is off | The option is on |
    | - | - | - |
    | Ctrl+T, the first navigation to a site | goes into `Work` | goes into `Work` |
    | Ctrl+T, a page of an extension or the settings of the browser, then a site | goes into `Work` | goes into `Work` |
    | an empty new tab is moved into the group, then a site | the same tab at the move, with the site it goes into `Work` | the same |
    | by a link from a page without a container | stays without a container | goes into `Work` |
    | F5 or a navigation on a long-standing tab without a container | stays without a container | goes into `Work` |
    | brought back by the browser, was without a container | stays without a container | goes into `Work` |
    | the button "new tab" of the add-on | opens in `Work` | opens in `Work` |

    When a group needs the handler of requests ([isNeedBlockBeforeRequest](/addon/src/js/groups.js#L1355)) and what the conflict page offers (decision 14) this decision does not change: a
    new tab without a container still goes into the container of the group at the first request.

    A prototype on the stub, `sandbox/container-bugs/rule-proto/`, checks the question about an open tab: the scene `reload` of the probe `two-devices.test.js`, a tab without a container in
    the group `Work` loads its address anew — with the option off it stays as it is, with it on it is reopened in `Work`. The prototype has no mark "new".

    Alternatives:
    - one rule without the row "without a container → the container of the group", and the container of a new tab is named by the one who creates it — so it was written at first and rejected
      by the developer: a Ctrl+T tab would be left without the container of the group, and one rule would have to answer differently in different places of the add-on;
    - count as new a tab with an opener too — rejected by the developer: a tab by a link inherits the container of the page;
    - take the mark off by any address that is not empty — so it was written at first and rejected by a fact of the browser: when an extension replaces the new tab page, a Ctrl+T tab 16 ms
      after its birth shows the address of its page, `moz-extension://…`, without a request (R21.09, Firefox 163; [BEHAVIOR-CREATE-TABS.md](/docs/BEHAVIOR-CREATE-TABS.md) §77). The mark was
      taken off before the first navigation, and a Ctrl+T tab was left without the container of the group, though in a clean profile and in 5.3.1 it gets it. The rule would hold a list of
      "empty" addresses and depend on what a new tab shows;
    - take the mark off where it was decided by, in the request or in the move — so it was written at first and rejected by the review of the plan: a request does not always reach the handler.
      The handler is off while no group needs the requests ([isNeedBlockBeforeRequest](/addon/src/js/groups.js#L1355)), and for a tab without a group it exits before the decision. The mark
      stayed, and a long-standing tab was recreated in the container of the group, as in No. 107;
    - set the mark in `processCreated`, after its wait of 50 ms — so it was written and rejected by the analysis with the developer: the event with the address comes before the mark (place 1
      above);
    - take the mark off also in the request, after the read, as a spare way — rejected by the analysis: in the gap between the request and the event with the address the tab is still new (place 5
      above);
    - take the mark off by `{status: complete}` — rejected: the tab shows the site before the end of the load (place 3 above);
    - read the tab from the browser anew in `processCreated`, to check the address of a tab created during the start — rejected: an extra call of the browser for every tab without an opener; the
      condition "the add-on has finished its start" decides the same without a call;
    - set the mark on every tab without an opener, and do not look at the container and the address at the birth — so it was written at first and rejected: the session would have to be read for
      every tab, and a tab born unloaded on an address of the web would count as new until its first load and would go into the container of the group;
    - one rule for all the cases, as it was — rejected: a long-standing tab loses its container unasked;
    - do not touch a tab of source code: the handler skips a tab that shows `view-source:` at the moment of the request — so it was written at first and rejected by the developer. This is an
      exception in the handler, a reservation about the first load (Ctrl+U and `view-source:` typed in an ordinary tab cannot be told at the moment of the request: the bug of the browser 1683646)
      and a fact that is not measured. It is simpler to count such a tab as a tab of its page;
    - the hotkey "a new tab in the container of the group" — a new function, a separate change.

21. **The one who creates a tab says whether it is new.**
    The design assumed that [create](/addon/src/js/tabs.js#L563) can ask one rule about any tab it was given. Now there are two questions (decision 20), and whether a tab is new or saved is known only
    to the one who creates it.

    `create` asks about a tab it was given as about a tab with a container of its own. The answer is given by a new `getCookieStoreIdForExisting` in [tabs.js](/addon/src/js/tabs.js): the container of
    the tab when it may stay, the container of the group when it may not, and the answers by the address of decision 20; a container that is gone it replaces by a temporary one, as before
    (`temporaryIfGone`). This is the core of decision 22 with the ids of the browser. It is also called by the cleaning of removed containers
    ([replaceGoneContainers](/addon/src/js/groups.js#L1203)) and by [getCookieStoreIdForCompare](/addon/src/js/tabs.js#L2107), which asked `getCookieStoreIdForNew` before.

    The cleaning hands the rule a saved tab whole, with its address. Before, it handed only the id of the container: [replaceContainerIds](/addon/src/js/groups.js#L1165) named to its callback the id
    and the sign "this is a tab". Now it has two functions of the caller: one for a key of the group, the second for the container of a tab, and the second gets the tab itself (decision 26). The other
    calls — the ids of a backup, the names of the merge of a sync, the list of the containers of the data — give one function for both cases. Without the address the rule would take every tab of a
    removed container for a tab that is not of the web and send it into a temporary one. The group `Work` with the option on, a saved tab of a removed container:

    | The tab | Before this decision | With the address | Without the address |
    | - | - | - | - |
    | `https://…` | `Work` | `Work` | a temporary one |
    | a page of an extension | `Work` | a temporary one | a temporary one |
    | a page of the browser, `about:config` | `Work` | without a container | a temporary one |

    The alternative — leave the cleaning `getCookieStoreIdForNew`, which answers for a removed container as before — is rejected: the key `temporaryIfGone` would live in two functions, and a tab that is
    not of the web would get a different container by the way: one saved and opened later the container of the group, one opened at once a temporary one ([DESIGN-GROUPS.md](/docs/DESIGN-GROUPS.md) §9).

    The one who creates a new tab says so by a key of the tab itself, `asNew` (the developer): everything a tab needs lies in the tab. The container is decided in one place, in `create`: about a tab with
    `asNew` it first asks `getCookieStoreIdForNew`, and then, as about any tab, `getCookieStoreIdForExisting`, which does not change such an answer: in it the tab may stay. At first the container of a new
    tab was counted by the one who creates it and handed over as a value; then it was decided in two places, and the substitution "there is no id — without a container" stood twice. In
    [tabs.js](/addon/src/js/tabs.js) two functions put into a tab what it carries from its group into `create`:
    - `assignGroupKeysForNew` — for a new tab of a group: the id of the group, three keys of the rule and `asNew`. The container the caller named lies in the tab itself;
    - `assignGroupKeysForExisting` — for a tab that comes with a container of its own: the id of the group and three keys of the rule. It does not touch the container of the tab.

    Each takes one tab or a list and gives back the same it got. Before, the sets lay in `groups.js` in four functions, `getNewTabParams`, `getTabParams` and two for lists (the developer): what they give is
    the input of `create`, so their place is in the module of tabs, and the word `params` in the add-on is taken by the object of flags.

    A new tab is created by:
    - [add](/addon/src/js/tabs.js#L1226): the button "new tab" on the pages of the add-on, "open the link in a group" and "a bookmark into a group" in the menu. When the caller has named a container — "new tab
      in a container…" in the menu of the button — `add` puts it into the tab, and `create` asks `getCookieStoreIdForNew` about a new tab in this container;
    - [apply](/addon/src/js/groups.js#L63), when the group being shown has no tabs;
    - [createTempActiveTab](/addon/src/js/tabs.js#L1185), the stand-in tab of a group that became empty;
    - the tabs of a folder of bookmarks ([menus-bookmark.js](/addon/src/js/menus-bookmark.js));
    - the help page of the notification of a conflict of containers ([background.js](/addon/src/background.js)).

    With a container of its own a tab comes:
    - from a backup ([reconcile](/addon/src/js/tabs.js#L2274));
    - after the undoing of the removal of a group ([restore](/addon/src/js/groups.js#L706)) and from an archive ([archiveToggle](/addon/src/js/groups.js#L1049));
    - from a closed window ([tryRestoreMissedTabs](/addon/src/js/windows.js#L718));
    - from a request and from a move into a group: [onBeforeTabRequest](/addon/src/background.js#L105) and [recreateTabsForContainer](/addon/src/js/tabs.js#L1499) recreate a tab in the container
      `getCookieStoreIdForNew` has already answered.

    The sync still passes nothing but the id of the group (decision 12). Such a tab has no settings of the group, and `create` asks about it as about a tab of a clean group (decision 26): it stays in the named
    container, and the cloud has already named the final one (decision 22).

    The migration entry "6" calls `createTempActiveTab` while the storage has groups of the former format. Such a group may have no key `newTabContainer`, and the container of the group is read as "no container"
    (by the code: `Containers.get` for an empty id gives the default container).

    In the prototype (`sandbox/container-bugs/rule-proto/`) those who create are parted into two sets the same way, and the tests of the repository of the stand-in tab, the restore, the archive and the undoing of
    the removal are green. The container of a new tab in the prototype was taken straight from the key of the group, not from `getCookieStoreIdForNew`.

    Alternatives:
    - a flag "the tab is new" in `params` for `create` — rejected: `createMultiple` calls `create` without `params` ([DESIGN-PARAMS.md](/docs/DESIGN-PARAMS.md) §1), and a key of the tab reaches `create` by any way;
    - a key on an existing tab, and new by default — rejected by the developer: `create` more often creates a tab by a ready description, and the question about an existing tab carries the rules for tabs without a
      group — pinned ones, ones from the cloud, copies: a removed container is replaced by a temporary one, a page of the browser goes without a container. We write for the majority, the minority sets the flag.

22. **The cloud names a tab by the container its group gives it, and the sync looks for pairs by it (No. 108).**
    The sync assumed that a tab on two devices stands in one container: [matchTabs](/addon/src/js/sync/cloud/cloud.js#L539) counts a tab of the cloud and a tab of the device as one by the address and the container. Now
    it is possible that a group with the option on has moved the tab into its container on one device, and on another not yet: the move happens at the next request of the tab, on each device at its own time. To the sync
    these are two different tabs, and each device answers with a copy (the record No. 108 in `proposal.md`).

    **The core of the rule.** The question about an open tab of decision 20 is a new function `getCookieStoreIdByUrl` in [tabs.js](/addon/src/js/tabs.js): it gives the container of the tab when it may stay, and the
    container of the group when it may not. It gets the address and the container of the tab, the container of the group, the name of "no container", the sign "the container of the tab is a temporary one", the option and
    the list of exclusions. By the address it first of all answers for the tabs the group does not decide for (decision 20): to a tab with an address that is not of the web it gives its container, to a page of the browser
    "no container". It does not know the names of the containers of the browser: it compares what it was given. `getCookieStoreIdForExisting` (decision 21) is the entry for code with the ids of the browser: it calls the core
    and adds what it knows of the browser: a container of the group that is gone it reads as "no container"; an exclusion that names a removed container it does not count; with `temporaryIfGone` a removed container is
    replaced by a temporary one. `getCookieStoreIdForReopen` (decision 20) asks through it too. The sync calls the core with the names of the merge: `cloud-container-default`, `mapped-container-N`, `temporary-container`
    ([DESIGN-CLOUD-UPLOAD.md](/docs/DESIGN-CLOUD-UPLOAD.md) §7). There is no copy of the rule in the sync (the developer). The tabs the sync compares are already open or saved, so it does not need the question about a new
    tab.

    **The upload.** The record of a group for the cloud is built of the tabs of the device ([prepareCloudTabs](/addon/src/js/sync/cloud/cloud.js#L577)). A tab goes into it under the container the group gives it, not the one it
    stands in: the cloud holds the state the group demands. Which container this is is decided by the device where the tab is not moved yet, and only by it (the developer). The settings are taken of the group whose record is
    being built: in [prepareCloudGroup](/addon/src/js/sync/cloud/cloud.js#L594) of the local one; for a local tab in use that comes back into the record of the cloud with the cloud trusted
    ([syncTabs](/addon/src/js/sync/cloud/cloud.js#L712)) of the group of the cloud.

    **The pairs.** `matchTabs` looks for a pair in one pass, by the address and the container the group gives each of the two tabs. A tab of the cloud is already named by this container, so it is found both by the devices where it
    is in the final container and by the one where it is not moved yet. The settings are of the same group as at the upload. Tabs with one address are brought together in order, as before: the first with the first.

    The comparison of records with the local data trusted does not change: the record is already built with the final container and matches the gist by itself. The creation of a tab does not either: the sync creates it in the
    container the cloud names (decision 12), and the cloud names the final one.

    **A group the cloud has taken out of the archive.** On the device the group is still archived, and its tabs are saved there under their own containers; in the gist the group is out of the archive already, the tabs are named by
    the final ones. The sync finds the pair of a tab and takes the record of the device, and then creates all the tabs of the group anew ([syncTabs](/addon/src/js/sync/cloud/cloud.js#L712)): a tab would be created in the container
    of the archive, not in the one the cloud names. So in this branch a tab with a pair takes the container of the record of the cloud, as it already takes the sub-group from it. Found by the review of the plan; an agent's run on the
    prototype: the gist has `Work`, the tab is created without a container.

    For a group with the option off the group gives a tab its own container, so it is this one that goes into the cloud, and the pairs are looked for by it too: for such a group the sync works as before.

    A gist written before this decision can name a tab by a container that is not the final one. Its pair is found the same way, by the container the group gives, and the very first upload with the local data trusted writes the final
    one.

    The runs, `sandbox/container-bugs/rule-proto/two-devices.test.js`; `MATCH=exact` is the present code, `UPLOAD=rule` is this decision. The group `Work`, on the device B the tab is in use:

    | The scene | The present code | This decision |
    | - | - | - |
    | the option is off, a tab without a container (`plain`) | one tab each, no uploads | the same |
    | the option is on, the tab on B is without a container (`plain`) | on A it is created without a container; when it is opened and goes into `Work`, two tabs each on A and B, 2 uploads | the gist has `Work`, on A it is created in `Work` at once, no uploads |
    | the option is on, the tab on B is in `Bank` (`bank`) | the same, two tabs each on A and B | the gist has `Work`, on A it is created in `Work`, no uploads |
    | then each device in turn gets a new tab (`upload-other`) | — | one upload per new tab |
    | the address stands twice, in `Work` and without a container; on B one was closed (`twins`) | — | on A one is left too |
    | one device, the address stands twice: without a container with an opener and in `Work` without one (`opener-twins`) | one upload, the second one has no opener | the same |
    | "no container" is among the exclusions; on A the same address was opened in `Work` (`excluded`) | — | two different tabs on A and B |
    | then the option was turned off on B (`option-off-later`) | — | on A the tab `Work` is closed, one without a container is created, once |

    The tests of the repository on the prototype are green but for one, which is red in the prototype for another reason: there the rule of an open tab is asked about a new one.

    A similar comparison in the restore is rejected (decision 8), and its reasons are not here:
    - in a sync pairs are looked for inside one group, by its id: tabs cannot change groups;
    - "no container" is named in the merge the same for a tab and in the list of exclusions, `cloud-container-default`: an exclusion finds a tab of both sides.

    By the same `matchTabs` are compared the tabs of the archives and the tabs of a group that came back into the cloud and is merged by a union ([DESIGN-CLOUD-UPLOAD.md](/docs/DESIGN-CLOUD-UPLOAD.md) §3): their rule is the same.

    Alternatives:
    - the cloud keeps the container a tab stands in, and the comparison of records counts as equal the tabs the group gives one container — so it was written at first and rejected by the developer: the decision about the container is
      smeared over the devices, and the gist has the container of the one who uploaded last. A prototype (`sandbox/container-bugs/match-proto/match.test.js`) showed the price of a mistake too: the pairs alone without such a comparison
      give an upload of the gist at every sync, 6 over 3 rounds;
    - two passes, first by the address and the container itself, then by the container the group gives — so it was written at first and rejected after the review: when an address stands in the group twice, the first pass brings together the
      wrong tabs. In the scene `opener-twins` the tab of `Work` got the opener of another tab, and the gist was uploaded a second time without a single change (`PASSES=1` in the probe is one pass, without it two);
    - create a tab from the cloud by the settings of the group — not needed: the cloud already names the final container;
    - a record of the rule of its own in [cloud.js](/addon/src/js/sync/cloud/cloud.js) with the names of the merge — rejected by the developer: the rule is one.

23. **The new tab page is named in the cloud by one address, `about:newtab` (No. 109).**
    The sync assumed that a tab created by an address of the cloud shows this address. Now it is known that this is not so for the new tab page. A new window opens with the tab `about:home`
    ([BEHAVIOR-CREATE-TABS.md](/docs/BEHAVIOR-CREATE-TABS.md) §26). `tabs.create` takes neither `about:home` nor `about:newtab`, so [prepareUrlForCreate](/addon/src/js/tabs.js#L664) creates such a tab by a call without an address (§16), and
    the browser opens its new tab page in it. On one device the tab names `about:home`, on another `about:newtab`, [matchTabs](/addon/src/js/sync/cloud/cloud.js#L539) compares the addresses, and each device answers with one more tab: a tab and
    an upload of the gist per round (the record No. 109 in `proposal.md`; the probe `sandbox/container-bugs/new-tab-proto/new-tab.test.js`, the scene `home` with `ROOT=../../../` and `CONTAINER=none`: 7 uploads over 4 rounds).

    The rule (the developer): a tab goes into the cloud as it is on the device, and the device that gets it decides itself how to create it and what to compare it with.

    | The tab on the device | In the cloud |
    | - | - |
    | `about:blank` | `about:blank` |
    | `about:home` | `about:newtab` |
    | `about:newtab` | `about:newtab` |
    | the address of the new tab page of this device, when an extension has replaced it | `about:newtab` |
    | any other | as it is |

    | In the cloud | The pair on the device | There is no pair — is created |
    | - | - | - |
    | `about:newtab` | `about:home`, `about:newtab` or the address of the new tab page of the device | a tab without an address: the browser opens its new tab page |
    | `about:blank` | only `about:blank` | `about:blank` |
    | any other | the same address | the same address |

    The address the cloud names a tab by is given by one new function in [cloud.js](/addon/src/js/sync/cloud/cloud.js), `getCloudUrl`. It is used by both places where the sync looks at an address:
    [prepareCloudTabs](/addon/src/js/sync/cloud/cloud.js#L577), when it builds the record of a group for the cloud, and `matchTabs`, when it looks for pairs, for both sides. The creation does not change: the address `about:newtab` of the cloud
    `prepareUrlForCreate` already turns into a call without an address. The comparison of records with the local data trusted does not change either: the record is built with the addresses of the cloud and matches the gist by itself.

    `about:blank` is not of this class (the developer): such a tab the browser creates as asked, and it has to come back from the cloud as itself. The setting of the browser "New tabs: Blank Page" does not hinder this: such a tab names `about:newtab`,
    not `about:blank` (R21.09 with this setting, `BEHAVIOR-CREATE-TABS.md` §78).

    **A device where an extension has replaced the new tab page.** There a tab created without an address names the address of the page of the extension (R21.09, `BEHAVIOR-CREATE-TABS.md` §77; for a call of `tabs.create` without an address — by the word of
    the developer). The device has to know this address, otherwise a tab it created itself from `about:newtab` it will upload as another one, and the circle is the same. The address is given by one new function in `cloud.js`, `getNewTabPageUrl`; the sync
    calls it at its beginning ([sync](/addon/src/js/sync/cloud/cloud.js#L132)) and hands the answer to `getCloudUrl`:
    - there is the permission `browserSettings` ([hasPermission](/addon/src/js/browser-settings.js#L7)) — the address is named by `browserSettings.newTabPageOverride`: it matches the address the tab shows (§77, §78);
    - there is no permission — a workaround, a probing:
      1. the address lies in a variable of the module and in `storage.session`; the browser clears it at a restart itself, so the probing goes once per session of the browser, and a restart of the background does not repeat it;
      2. [create](/addon/src/js/tabs.js#L563) creates a pinned inactive tab without an address: pinned tabs are outside the logic of the add-on. The tab is created with the index 0, as the tab of
         [createTempActiveTab](/addon/src/js/tabs.js#L1241): without an index the browser places a tab by the setting `newTabPosition`, and with `afterCurrent` after an active tab of a sub-group puts it into this sub-group, a pinned one too (the sources of
         Firefox 160.0, `#insertTabAtIndex` in `Tabbrowser.sys.mjs`; not measured in the browser);
      3. the function reads the tab until it names an address, for no longer than 100 ms, without a listener of events of its own;
      4. the address is remembered, the tab is closed. A tab that after 100 ms is still on `about:blank` gives no address: until the end of the session only `about:home` and `about:newtab` count as the new tab page.

    The address is kept in the form the add-on holds the addresses of tabs in: a page of an extension by the id of the extension ([urlToAddon](/addon/src/js/tabs.js#L2138)).

    The probing is a crutch, not a part of the add-on (the developer): one function without links to the rest of the code, and the code is not made more complex for its sake. The place is chosen next to the only one who calls it. What it does not cover is written
    in the risks.

    A backup, an archive and the undoing of the removal of a group do not change: there a tab is saved with the address it names, and is created as before.

    Checked: both tables by a prototype on a copy of the code of the repository, `sandbox/container-bugs/empty-url-proto/`: the scene `home` of the probe with `ROOT=../empty-url-proto/` — one upload and rest, with a container of the group and without; the test of
    the scenario "The cloud names the tab of a new window as another device created it" is green there, as are the other tests of the copy. The row about the replacement and the function `getNewTabPageUrl` — by the code and by R21.09: the stub does not model a
    replacement of the new tab page.

    Alternatives:
    - one address `about:blank` for any empty tab — rejected by the developer: a saved empty tab would come back as an empty page without a search, not as the new tab page;
    - the sync does not touch open empty tabs — rejected by the developer: the offsets of the openers of tabs (`openerOffset`) break;
    - `about:blank` in one class with `about:home` and `about:newtab` — rejected by the developer: a real tab `about:blank` would not come back from the cloud as itself;
    - reset the address of the probing when the list of extensions changes, and wait for the page longer — rejected by the developer: the code is not made more complex, this is a care of the user.

24. **The answer of a move names a tab that is alone in its window too (No. 110).**
    The design assumed that the answer of `tabs.move` names every tab that after the call stands where it was asked to. Now it is possible: a tab stands in place, and the answer does not have it. A tab that is alone in its window and stays in it the browser does not move and
    does not name in the answer; the next tabs of the list stand right after it, as after a moved one.

    The fact of the browser is [BEHAVIOR-MOVE-TABS.md](/docs/BEHAVIOR-MOVE-TABS.md) §11 (R45.15–R45.17, Firefox 163):
    - a tab that is alone in its window, at a move in its own window, is not named in the answer: to its own index, to the end and past the end with the window named; there are no events;
    - in the list "the only tab of a window, then a tab of another window" the second one lands at the index 1, though 0 is named, and the answer names only it;
    - a tab sent across the border of the pinned ones does not move and is not named in the answer, both ways.

    The stub models it the same way (`moveTabs` in [browser-stub.js](/browser-stub/browser-stub.js)); the symptom in the popup the developer saw in Firefox 163. The edit was made before the run, by the sources of Firefox (`ext-tabs.js`, `move`); the run confirmed them.

    The answer of the browser enters the add-on in one place, in [moveNative](/addon/src/js/tabs.js#L1593), and three read it. A run on the stub on the code before the edit (`sandbox/container-bugs/only-tab/probe.test.js` with `FIX=off`):
    - [move](/addon/src/js/tabs.js#L1305) writes the group only to the tabs of the answer:
      - [add](/addon/src/js/groups.js#L464) for a window with one tab, from the popup: the group stands in the window, the tab is without a group;
      - the setting "create a group for a new window" ([onCreated](/addon/src/js/windows.js#L396)): the group of the new window has no tabs;
      - the same when the default group has a container: [recreateTabsForContainer](/addon/src/js/tabs.js#L1499) goes before the move and manages to recreate the tab in the container, and no one writes the group to it;
      - a tab of such a window is moved into the group of this window by hand: the answer is empty, there is no group;
    - [moveToWindow](/addon/src/js/tabs.js#L1442): the only tab of a window goes first in the list, after it a tab of another window — the answer has only the second, and [runGrandRestore](/addon/src/js/windows.js#L95) puts the answer into the list of the tabs of the group. What
      the user sees of this was not run;
    - [ensureSorted](/addon/src/js/tabs.js#L2332) for two tabs, each alone in its window: the answer is empty. So it happens at the restore of a backup ([reconcile](/addon/src/js/tabs.js#L2274)); the answer is not read further there.

    The rule is one and stands where the state enters: the answer of `moveNative` names every tab that stands where it was asked to, in the order of the list. Right after the call of the browser, when the answer is shorter than the request, `moveNative` brings back into it a tab that is
    not there, if it stays in its window and the window has no one but it and the tabs this same call brought from other windows. The tabs of the window are read for this from the browser, `tabs.query` with the window. The object of the tab read before the move is brought back: nothing has
    changed for it.

    Why "no one but the brought ones": in the list "the only tab of a window, then a tab of another window" by the end of the call the window already has two tabs, and a simple count "the window has one tab" would not have told the first one.

    A tab the browser refused to move across the border of the pinned ones is not named in the answer either, but it is not in place: its window has pinned tabs, it does not come under the rule and is not brought back into the answer. If it got the group, the group would stop being one block
    ([DESIGN-GROUPS.md](/docs/DESIGN-GROUPS.md) §2).

    `move`, `moveToWindow` and `ensureSorted` do not change: all three get a right answer.

    Checked by a prototype on a copy of the code, `sandbox/container-bugs/only-tab/`: six scenes of the probe — with the edit the only tab of a window gets the group from the popup and with the setting, with a container of the default group the first site opens in it, `moveToWindow` and
    `ensureSorted` name both tabs, the refusal at the border of the pinned ones stays a refusal. The tests of the modules on the prototype give the same red ones as on the code of the repository.

    There are no requirements in the specs: the groups have no spec of their own. The promise is checked by the tests of the modules in [groups.test.js](/addon/test/groups.test.js) and in a new [tabs.test.js](/addon/test/tabs.test.js), and the scenario "The tab of a new window that gets a group" of
    the spec `containers` is run in a window with one tab.

    Alternatives:
    - fix it in `move`, as in the hypothesis of the record of the bug — rejected: `moveToWindow` and `ensureSorted` read the same answer;
    - count as moved any tab the answer does not have — rejected: a tab the browser refused at the border of the pinned ones would get the group while standing outside its block;
    - count the tabs of the window before the call — rejected: this is a call of the browser for every move, not only for one where the answer is shorter than the request;
    - a separate function for this step — rejected by the developer: the block stands in `moveNative`, right after the call of the browser.

25. **The stub models the browser exactly: code and tests are not written to it (for No. 109).**
    The design assumed that the sync calls nothing the stub of the browser does not know. Decision 23 added two calls: [getNewTabPageUrl](/addon/src/js/sync/cloud/cloud.js#L145) with the permission `browserSettings` reads `browserSettings.newTabPageOverride`, and without it creates a pinned tab without an
    index. The stub answered "not modeled" to both, and to a tab in `icecat-default` too: before the probing the IceCat test did without tabs.

    The developer's rule: the add-on is written to the browser, and the stub for the tests models it exactly. So there are no workarounds: no index of the probing for the sake of the stub, no permission for the IceCat test, no prop model in the tests. In
    [browser-stub.js](/browser-stub/browser-stub.js) are modeled:

    - **All the settings of `browserSettings`**, with `colorManagement` ([BROWSER_SETTINGS](/browser-stub/browser-stub.js#L5100)): `get`, `set`, `clear`, `onChange`. A setting is what the browser makes of its preferences; the value the add-on has set is kept apart from them. `ftpProtocolEnabled`,
      `homepageOverride` and `newTabPageOverride` are read-only: `not_controllable`, `set` and `clear` answer `false`. `newTabPageOverride` names `about:newtab` ([BEHAVIOR-CREATE-TABS.md](/docs/BEHAVIOR-CREATE-TABS.md) §77, §78). The source is the sources of Firefox 160.0, the version of the schemas of the
      stub: `ext-browserSettings.js`, `ExtensionPreferencesManager.sys.mjs` and the files where the preferences are set.
    - **The place of a tab without an index and without an opener** ([placeAfterActiveOf](/browser-stub/browser-stub.js#L6774)), by `#insertTabAtIndex` in `Tabbrowser.sys.mjs`: a pinned one with `atEnd` and `relatedAfterCurrent` lands at the end of the pinned ones, with `afterCurrent` right after the active pinned
      one; an unpinned one with `afterCurrent` before the next visible tab or sub-group after the active one.
    - **The names of the stores by the browser of the profile** ([STORE_NAMES](/browser-stub/browser-stub.js#L187)): a profile of IceCat names the default store `icecat-default`, the containers `icecat-container-N`, any other one as Firefox. The name of the default store of another browser is refused:
      `Illegal cookieStoreId: <id>` (§73; for Firefox by the words of the developer). The names are chosen once, at `launch`, and all the places of the stub read them of the profile. A test learns them from a new tool `profile.cookieStore(name)`.

    Copies of the sources lie in `sandbox/firefox-src/FIREFOX_160_0_RELEASE/`. The work in the stub was done by two agents by an assignment; rechecked by the sources are the read-only settings, `contextMenuShowEvent`, `newTabPosition` and the place of the insertion of a tab, the other settings are taken by the report of
    the agent.

    What stays "not modeled", there are no facts:
    - a pinned tab without an index with `afterCurrent` when the active tab is in a sub-group: by the sources the browser puts it into this sub-group, and what a pinned tab does in a sub-group is not known;
    - `get` with `incognito`, `set` without a value, a string not of printable ASCII characters for `imageAnimationBehavior`;
    - `newTabPageOverride` and `homepageOverride` when the tested add-on itself replaces them in the manifest;
    - a container by the name of another browser and any other string in `cookieStoreId` of `tabs.create`.

    A replacement of the new tab page by another extension the stub still does not model: for this one has to know what `tabs.create` without an address opens, and only Ctrl+T is measured (§77). The manual scenario of the spec `cloud-sync` stays manual.

    Alternatives:
    - a prop model in the two tests, `profile.handle` — rejected by the developer: the tests would be written to the stub;
    - model one `newTabPageOverride.get` — rejected by the developer: the settings are modeled whole.

26. **The code is read by a human: the names and the contract of the rule of the container.**
    What was left of the analysis of the code of groups 26–28 with the developer. The behavior of the add-on does not change but for one thing: a developer's mistake in the rule of the container now breaks loudly.

    **The rule of the container always gets a group.** The design assumed that the rule itself will complete a group it was not given: [getContainerContext](/addon/src/js/tabs.js#L2157) substituted an empty list of exclusions, and the container and the option it read as `undefined`. The pinned tabs went with `{}` and with
    `{tabs}`, [create](/addon/src/js/tabs.js#L605) with three keys of the tab, which could be absent. It was not seen from the call that there is no group, and a forgotten key did not differ from a group without a container.

    Now:
    - `getContainerContext` holds no defaults and throws an error when the group has no `newTabContainer`, `ifDifferentContainerReOpen` or `excludeContainersForReOpen`;
    - whoever has no group gives a clean one, `Constants.NEW_GROUP`: the comparison of the pinned tabs in [restoreBackup](/addon/src/background.js#L1255) and their cleaning in [load](/addon/src/js/addon-data.js#L17) in [addon-data.js](/addon/src/js/addon-data.js);
    - `create` puts a group together of the three keys of the tab, and to a tab without `newTabContainer` gives a clean group. So go the tabs of a sync, the pinned tabs of a backup, the probing of the new tab page, the help page, the tabs of the menu and the stand-in tab of the migration entry "6": a group of the storage
      before version 4.0 does not hold the three keys.

    The values are the same as came out of `undefined`: without a container, the option is off, there are no exclusions. The check found two places in the tests with an incomplete group; the code of the add-on had none.

    Alternatives:
    - `null` in the place of the group — rejected: the contract of every function of the rule changes;
    - the default `group = {}` — rejected: a forgotten group stops breaking loudly;
    - in `create` a clean group with a substitution per key — rejected: a key that was forgotten to be put into the tab would silently become the value of a clean group.

    **The walk over the containers of a group calls one function for a key and another one for a tab.** [replaceContainerIds](/addon/src/js/groups.js#L1147) called one function for both cases and named to it the tab or `null`, and the cleaning told the cases apart by checks `if (tab)`. Now it takes a second function, for the
    container of a tab, by default the same one; [replaceGoneContainers](/addon/src/js/groups.js#L1188) has two.

    **The names.**
    - The name, the color and the icon of a container together are `look`, as in the docs: [getLookKey](/addon/src/js/containers.js#L264), [toSupportedLook](/addon/src/js/containers.js#L292), [getSupportedLooks](/addon/src/js/containers.js#L269), in [groups.js](/addon/src/js/groups.js) —
      [updateContainerLook](/addon/src/js/groups.js#L1306). The string of them is `lookKey`. `supported` means one thing: the browser has this. The word `view` in the add-on is taken by the look of the icon of a group and by the layout of the manager.
    - [markFreshAndLoadGroup](/addon/src/js/tabs.js#L194) names both things it does: it sets the mark and begins the read of the group from the session.
    - The menu "new tab in a container…" ([context-menu-tab-new.vue](/addon/src/components/context-menu-tab-new.vue)) hands the rule a tab `{cookieStoreId}`, not the object of a container.
    - In the tests a string with the id of a container is named `cookieStoreId…`, not `container…`.

## Risks / Trade-offs

The first five are the price of decision 4. Each happens once per one change, after it the syncs upload nothing and move nothing (for the
fifth one, after one or two uploads that follow); neither tabs, nor groups, nor containers are lost.

- [The browser has renamed an icon or a color] → accepted. The device uploads its container under the new look. On a device that does not
  know the new name the tabs of the groups open anew once in a new container, without the cookies of the former one; the former one stays in
  the browser.
- [The user has changed the name, the color or the icon of a container] → accepted, so it was before too: to the sync this is another
  container, on other devices the tabs of the groups open anew once in a new one.
- [A device was updated and learned a color or an icon in whose place it created a container] → accepted. Its container is no longer the one
  the gist describes: it goes into the gist under its own look, on other devices the tabs open anew in a new container, a tab that is worked
  in gets a copy.
- [The data has got a description with the very look that another description was given] → accepted. The look of the second description shifts to
  the next one, the tabs of its container open anew once.
- [A description whose look stood before it left the gist by an upload of the device itself] → accepted. The look of the other description
  shifts back, and its tabs stay in the former container.
  - Example: the device does not know `robot`. The gist has `Work`, orange, `fingerprint` and `Work`, orange, `robot`, for the second one
    `briefcase` is created. The last tab of the first container was closed on the device, and the upload removed its description.
  - The first free look for `robot` is `fingerprint` now, and its tabs live in `briefcase`. The next sync without a single change uploads the
    gist: the container goes under its own look, `briefcase`, instead of the description of `robot`.
  - On other devices the tabs open anew once in a new container `briefcase`.
  - When there are two unknown descriptions, `alien` and `robot`, two uploads follow. Between them the tabs of `alien` lie in the gist under the
    description of `robot`: a device that syncs at this moment will open them in the container `robot`, with its cookies.
  - It takes at least two containers with one name and color, one of them with an icon the device does not know.
  - Checked on the stub on the device that uploads: `sandbox/container-bugs/review-86/description-leaves.test.js`. What other devices do — by
    the code.
- [The browser does not answer the read of the containers, the colors or the icons for 30 seconds] → accepted by the developer: the module does
  not load, the add-on does not start until a restart, the data is whole. The log gets 599 `warn` records and one error, the last refusal of the
  browser; it gets into the saved ones. If the browser would have answered later, the add-on will not live to see it.
- [A container of the user's own profile was renamed after the backup or got another color or icon] → accepted: the restore creates a container
  with the former description, without cookies. The changed container stays in the browser together with its cookies.
- [The user's own profile has two fully equal containers] → accepted: the restored groups and tabs of both get into the first of them, as in the
  sync too. A group that named the second one names the first one after a sync or a restore.
- [The user has reordered equal containers in the settings of the browser] → accepted: after the next start of the add-on another one counts as
  the first, and the next sync or restore moves the groups into it.
- [A backup of a version before 6 is restored in the user's own profile] → accepted: the file is counted as a foreign one. A container the file
  names without a description is created under a name that is its id next to the real one, and a pinned tab of it opens a second time, in the new
  container.
- [A storage of a version before 4.0 with a saved tab of a container that is already gone] → accepted by the developer, not fixed. The migration
  creates for such a tab a container named `undefined N`: such a storage has no title of the temporary container yet. The add-on counts it as an
  ordinary one; the tabs are whole, the user removes or renames the container in the settings of the containers of Firefox. This is data of 2019:
  the edit and its support cost more.
- [Containers with an id for a name stay in the profile] → accepted: these are ordinary containers, the add-on does not remove them. There are as
  many as there are different ids without a description in the file; the user will rename or remove them.
- [The description of a container was removed by hand from a file or a gist of version 6] → accepted, the data is not mended. The sync stops with an
  error, as before this change too. The restore reads such an id as an id of this profile: the container with this id is taken, and if there is none,
  the tab gets a temporary container or a container by the settings of the group.
- [A container that became a temporary one was renamed back] → accepted: the group does not bring it back. So it was before too, after a restart.
- [An ordinary container became a temporary one through a change of the title in the settings: its name matched the new title and its own number] →
  there is no event `removed` ([updateTemporaryContainerTitle](/addon/src/js/containers.js#L424)), the cleaning will reach it at the next start or at the
  removal of any container.
- [The gist was written before decision 22 and names a tab not by the container its group gives it] → the sync creates it in the named container, and a
  group with the option on moves it at the first request; the first upload with the local data trusted writes the final container into the gist.
- [A long-standing tab without a container in a group with a container and the option off stays without a container] → accepted: before this change it went
  into the container of the group at the first navigation. Whoever expected this turns the option on.
- [A tab by a link from a page without a container stays without a container with the option off] → accepted by the developer: the browser gave it the
  container of the page. Before this change it went into the container of the group.
- [A Ctrl+T tab gets the container of the group not at once but at the first navigation] → as before: the add-on sees the request, not the key press; until
  the navigation the tab stands without a container.
- [The browser brought back a closed tab whose session had no group] → to the add-on it is new: a tab without a container will get the container of the group
  of its window at the first request.
- [An open page of the browser (`about:`) stands in a container] → stays as it is: the add-on cannot recreate it. Without a container it only goes into the
  gist and is created from a saved one.
- [A tab with an address that is not of the web, in a group with the option on, stays in its container] → accepted by the developer: before, at a move into the
  group and at the creation from a backup or an archive it got the container of the group.
- [A tab of source code in a group that reopens it becomes an ordinary page at F5 or at a navigation] → accepted by the developer, as before: its request comes
  without `view-source:` (`BEHAVIOR-CREATE-TABS.md` §21).
- [An empty group is opened in a new window: the group takes the tab of the window for itself, without creating a new one
  ([apply](/addon/src/js/groups.js#L63))] → the order is settled (decision 20, place 1): the read of the group from the session stands in the queue of the cache in
  `tabs.onCreated` itself, and `apply` writes the group to the tab through the same queue, after the answer of `windows.create()` and several more calls of the
  browser. The read sees a session without a group, the tab is new, as now. The events of a new window come before the answer of `windows.create`
  (`BEHAVIOR-CREATE-TABS.md` §66): measured for a window with addresses; for a window without an address the event of the tab is measured (§26), and the answer is not
  noted in that measurement.
- [A tab is created while the add-on is starting, before `addEvents`] → accepted by the developer: it is an open one, as a tab that outlived a restart. An empty tab
  opened in these seconds stays without a container at the first navigation in a group with the option off.
- [A page of the add-on opened past `Tabs.create`: the options, the manager, the welcome page] → to the add-on this is a new tab of the browser: a navigation from such a
  page to a site in the same tab takes it into the container of the group. So it is now too.
- [The first page of a new tab is not of the web: the settings of the browser, a page of an extension] → the tab stays new and at the first navigation to a site goes into
  the container of the group, as in 5.3.1.
- [A new tab never had a page of the web] → the mark "new" lives until the tab is closed: one number in memory per such tab.
- [An empty new tab was moved into a group with a container] → accepted: at the move it stays as it is and goes into the container of the group at the first navigation to a
  site. Before, the move recreated it at once.
- [An empty tab of a group outlived a restart of the add-on or of the browser] → accepted: the mark "new" lives in memory, after a restart the tab is an open one and at the
  first navigation stays without a container. Before, it went into the container of the group.
- [A tab the browser creates otherwise] → the add-on judges by the signs of the event `tabs.onCreated` (decision 20), whatever they are: the opener, the container, the address
  at the birth. A tab born with an address of the web is an open one, one with an opener too; one born empty and without an opener is new until it loads a page. By the word of
  the developer, without a measurement: a link with `target="_blank"` opens as by a click of the wheel, with an opener; the button "+" as Ctrl+T, without an opener. It is not
  measured whether a tab by the items of the menu of a link, by a link from another program and a duplicate of a tab have an opener.
- [In the gist a tab stands in the container of the group, and on the device that uploaded it still in the former one] → accepted: so it is meant. A backup of the same device
  names it by the former container, and a restore creates it in the container of the group.
- [The settings of a group were changed so that the rule no longer gives the two tabs one container: the option was turned off, the container was changed, an exclusion was
  added] → accepted: the tab of the device and the tab of the cloud are different again. A tab that was not used is closed and created in the container of the cloud; a tab in use
  gets a copy. Once (the scene `option-off-later` of the probe `sandbox/container-bugs/rule-proto/two-devices.test.js`).
- [The probing of the new tab page: the machine has not shown the page in 100 ms] → accepted by the developer, a care of the user: until the end of the session of the browser the
  device does not know the address of its new tab page, and with a replacing extension the circle of uploads of No. 109 is possible.
- [A replacing extension was installed, removed or changed in the middle of a session of the browser] → accepted by the developer: the address of the probing is out of date until a
  restart of the browser.
- [The probing creates and closes a pinned tab once per session of the browser] → the tab flashes on the tab strip and stays in the "recently closed tabs" of the browser.
- [A call of `tabs.create` without an address with a replaced new tab page and with the setting "New tabs: Blank Page"] → not measured: Ctrl+T is measured (R21.09). That a call
  without an address opens the page of the extension is by the word of the developer.
- [A backup with a tab `about:home` restored twice] → as before: the tab is created as `about:newtab`, and the second restore does not find the open pair of it. Decision 23 changes
  only the sync.
- [The answer of `tabs.move` is shorter than the request] → one call of `tabs.query` of the window per tab the answer does not have. An ordinary move goes without extra calls.
- [A window has one visible tab and hidden ones] → not measured (`BEHAVIOR-MOVE-TABS.md` §11). The stub, by the sources of Firefox, counts all the tabs of the window: such a tab the
  browser moves and names in the answer, and the rule of decision 24 does not concern it. The published version has been creating groups in such windows for years.
- [The models of the settings of the browser and of the place of a tab without an index stand on the sources of Firefox 160.0, they are not measured in the browser] → the source is named
  at each model; the values of the preferences of a new version of Firefox are compared by hand ([browser-stub/README.md](/browser-stub/README.md)).
- [A pinned tab without an index with `newTabPosition: afterCurrent` and the active tab in a sub-group] → not measured. By the sources the browser puts such a tab into the sub-group; the
  stub answers "not modeled". The probing and the stand-in tab go with the index 0. The pinned tabs of a backup are created without an index
  ([createMultiple](/addon/src/js/tabs.js#L754)): No. 111 in `BUGS.md`, not fixed here.
- [A browser that is neither Firefox nor IceCat] → the stub names its stores as Firefox: not measured.
- [The stand-in tab reads the groups from the storage] → one read per stand-in.
- [A container was recolored or got another icon] → the button of the add-on and the menu of its groups are redrawn, though they show only the name: a rare action, several calls of the
  browser.
- [An open page of the add-on has many tabs of archives] → at every change of the containers the page copies the objects of these tabs.
- [Any other failure of the restore after the clearing still wipes the data] → this edit removes one cause of a failure, not the order of the steps.

## The analysis of No. 86: a sync of two browsers

The first edit of No. 86 wrote into the gist the look the device had given a container. A run showed that two browsers of different versions with one gist multiply a tab. Here it is written how the
analysis with the developer went: the conditions, what each variant stumbled over and what was settled on.

### The conditions

- Only the icon changes. The name and the color of the container are the same, so the container is called by its icon.
- `home`: Firefox 161. In it the icon `icon160` is renamed to `icon161`, the browser does not tell the former name.
- `work`: Firefox 160, knows only `icon160`.
- `icon1`, `icon2` are the first and the second icons of the list of `getSupportedIcons`, the same ones in both browsers.
- The version of the add-on on the devices is one. All the tabs lie in one group.
- The storage of the add-on has no icon: a group and a tab hold only the id of the container. The icon is in the browser, in the gist and in a backup, where the description is taken from the browser each
  time.

### The variants in order

1. **The look of the device is written into the gist** (the first edit). `work` replaces `icon161` by `icon1` and uploads. To `home` this is another container: the tab of the cloud is created in a new one,
   its own active one stays and goes into the gist. `work` replaces the icon again, and so every round: over 5 rounds 5 copies.
2. **The gist is not rewritten, the unknown is replaced by the first of the list.** The scenarios "`home` uploaded, `work` got, `work` uploaded, `home` got" pass. It breaks on two descriptions of the gist
   that are read the same: `icon160` and `icon1` are both `icon1` to `home`. It holds their tabs in one container and at the upload writes one description for both: the copies grow 2 → 4 → 6. Such a pair is
   created by the add-on itself too: a container created in place of the unknown one outlives its description in the gist and comes back there under its own look.
3. **A free look** (the developer's loop). It closes the gluing of two descriptions, there are no circles and no growth of copies in any scene. A renaming of an icon by the browser costs one opening of the tabs
   anew. **This variant was settled on**, it is decision 2.
4. **The only own container**: the unknown is not compared, and if there is exactly one container with the same name and the same known part, it is taken. A renaming passes without a single change while the device
   has one container of this name and color. It broke in three places:
   - the only container can be another one, with someone else's cookies;
   - as soon as there are two containers of one name and color, the link is lost, and the description in the gist is overwritten;
   - a repeated restore of a backup with two unknown icons and one own container creates one more container or swaps the two: the only container goes to the first description in order, and the one created for one
     description next time counts as fitting another.
5. **A memory of the sync**: after a sync it is written into `storage.lastSync` which container of the device is taken for which description. It closed the renaming and the case "the device has learned the icon" in
   all the runs, while only the browser changes the containers. It broke on an action of the user: a synced container is renamed, a new one with the former look is made. The memory holds the description for the
   first, the second goes into the gist under the same description, and the gist is uploaded at every sync, and the tabs are copied. This was found by a review by two agents; the fix demanded one more rule in the
   step of the memory.
6. **A temporary container instead of the unknown one.** The tabs of a container the browser cannot show open in a temporary one. In the gist all the temporary ones have one name, so the device writes "temporary" to
   the tab instead of its container: this is variant 1. In the run 2 → 4 → 6 → 8 tabs.

### The runs

The stub with two lists of icons is `sandbox/container-bugs/stub-162/`. The probes are in `sandbox/container-bugs/review/`, they are run from the root. `ROOT` is the sources of the add-on from the folder of the stub:
`../../../addon/src/` is the code of this edit. The prototypes of the variants lie in `sandbox/container-bugs/`: `review/src-keep` (variant 2), `lvl3-proto` (variant 4), `fix-proto` (variant 5 with the fix), `tmp-proto`
(variant 6). The scenes of the agents are in `sandbox/container-bugs/agents/`.

```bash
ROOT="../../../addon/src/" SCENE=rename node --test sandbox/container-bugs/review/vocabulary-probe.test.js
ROOT="../../../addon/src/" STEPS=series TRACKS=2 NAMES=same node --test sandbox/container-bugs/review/sequence-probe.test.js
node --test sandbox/container-bugs/agents/sync/collision.test.js
node --test sandbox/container-bugs/agents/find-similar/fuzz.test.js
```

The code of this edit:

| What was run | The outcome |
| - | - |
| a new icon, the second device has no such container (`new`) | stable |
| two descriptions that are the same to one browser (`two`, `two-first`, `first-icon-both`) | stable |
| the browser has renamed an icon after a sync (`rename`) | the tabs on the second device are opened anew once |
| an icon was changed to an unknown one, then the second browser learned it (`add`) | the tabs are opened anew, then one copy |
| three conditions of `sequence-probe`, the containers have different names | one opening anew per renaming, no copies |
| the same conditions, all the containers have one name and color | more openings anew: the looks shift with every new description |
| the scenes of the agents: three devices, colors, a removed name, removed containers, manual syncs, groups only on a device | no uploads in the quiet rounds |
| a repeated restore, 3000 random scenes per set | 0 new containers, 0 swaps |

There are no circular uploads of the gist and no growth of copies in any row.

The stub of the repository cannot do two browsers with different lists of icons: the tests of the repository take an icon it does not have, `robot`, and write the gist by hand, as another device.
