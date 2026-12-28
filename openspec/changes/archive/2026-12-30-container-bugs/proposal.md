# Proposal

## Why

Containers have known bugs: in a backup, at a restore, in a sync and at the clearing of the add-on. Some of them wipe the
user's data or stop the sync. Version 6 is not published yet, so it is better to fix them before the release. The records of
the bugs in full are in the section Bugs, their numbers are from `BUGS.md`, from where they were moved.

The bugs are worked out one by one. The change grows with them: the analysis and the decision, then a requirement, a decision
in `design.md` and a task group of this bug, then the edit and the check of the user. There is one archive, when the whole list
is worked out.

| Bug | What the user sees | State |
| - | - | - |
| No. 86 | the sync fails, and a restore with the clearing wipes the data: the browser does not know the icon or the color of a container | decided, described here |
| No. 53 | each restore of an old backup creates the container anew: the browser has renamed its color | decided, described here |
| No. 66 | the restore of a backup with an empty description of a container fails | closed without an edit |
| No. 80 | a restore takes another container with the same id | decided, described here |
| No. 82 | the tabs of different unknown containers get into one temporary one | decided, described here |
| No. 84 | the restore of the profile's own backup gives a double of a tab of a removed container | decided, described here |
| No. 62 | the clearing of the add-on leaves the temporary containers as ordinary ones | decided, described here |
| No. 96 | the container of a group is renamed into a temporary one: the group silently loses the container, a backup names it without a description | decided, described here |
| No. 97 | a tab created in a group without its settings stays without the container of the group: the stand-in tab of an empty group and the tabs of a sync | decided, described here |
| No. 98 | the page of a conflict of containers shows an error when the container of the group is a temporary one | decided, described here |
| No. 99 | the page of a conflict of containers: "exclude the container" changes nothing when the reopening of the group is off | decided, described here |
| No. 100 | a container was renamed or recolored: a plugin and the open pages of the add-on show the former look | decided, described here |
| No. 101 | the list of containers was not read at the start: the groups lose their containers for ever | decided, described here |
| No. 102 | two equal containers: a restore takes the first one, a sync the last one | decided, described here |
| No. 104 | a sync multiplies a tab that on another device stands not in the container of its group; brought in by the edit of No. 97 | decided, described here |
| No. 105 | the conflict page opened in a container does not learn that a container was removed; brought in by the edit of No. 98 | decided, described here |
| No. 106 | the dialog of the default group, open while a container is removed, brings the removed container back into the settings | decided, described here |
| No. 107 | a group that does not change the containers of tabs still moves a long-standing tab without a container into its own container; so it was in 5.3.1 too | decided, described here |
| No. 108 | a sync gives a copy of a tab the group moved into its container, on each device; a remainder of No. 104 | decided, described here |
| No. 109 | a sync piles up empty tabs and uploads the gist at every round while the tab of a new window, `about:home`, is active in a group | decided, described here |
| No. 110 | the only tab of a window does not get into a new group of the window: from the popup and with the setting "create a group for a new window" | decided, described here |

No. 96–102 were found by a review of this change by two agents; `BUGS.md` does not have them. The same review found No. 95, a
tab the add-on recreates by the former address while it loads another one: it is not about containers and is written into
`BUGS.md`.

No. 104–106 were found by a second review by two agents, after the list up to No. 102 had been worked out; `BUGS.md` does not
have them. Each was rechecked by the code, No. 104 by a probe on the stub. One more entry of No. 95 of the same review is added
to its record in `BUGS.md`.

No. 107–108 came out of the discussion of the last finding with the developer; `BUGS.md` does not have them. The cause of No.
107 was found by reading the rule of the container, both were checked by a prototype on the stub, what the browser does with a
new tab — by a round in `test-addon`.

No. 109 was found by a check of the sync on two devices after the edit of the move of decision 20 of `design.md`; `BUGS.md`
does not have it. It is not about containers, but the edit of the move opens it to the groups with a container, so it is fixed
here.

No. 110 was found while the test for No. 109 was written; the record is moved from `BUGS.md`. It is not about containers
either, but without it the tab of a new window does not get the group of the window, and the scenario of a new window of No. 107
does not hold, so it is fixed here, before the edit of No. 107.

## What Changes

**A container this browser cannot show (No. 86).** The add-on assumed that the description of a container from a backup or from
the cloud suits this browser as it is. The description could have been written by another version of Firefox, with an icon or a
color that are not here.

- The add-on asks the browser once for its colors and icons: `getSupportedColors` and `getSupportedIcons` are there since
  Firefox 153, the minimum version of the add-on.
- Which container of the browser a description names is decided by one function for a backup and for the cloud:
  1. the container with exactly this name, color and icon is taken;
  2. the color or the icon is unknown to the browser — the description gets the first look of the lists of the browser that no
     other description of the same data has; the container with this look is taken, if there is none, it is created.
- A device does not rewrite the description of a container in the cloud: the container goes into the gist under the description
  that is already there.
- There is no state between syncs and no guessing: the answer depends only on the data and on the browser.

What the user will notice:

- a sync and a restore of a backup pass; a container with an unknown icon appears with the same name and the first free icon of
  the browser;
- a repeated restore of the same backup does not create the container once more;
- on a device that knows the icon the container and its tabs stay as they were, the gist is not uploaded in a circle, the
  copies of tabs do not grow;
- when the name, the color or the icon of a container changes — by the user or after an update of the browser — to the sync it
  is another container: on another device the tabs of the groups open anew once in the new container, the former one stays.

**The former names of colors in a backup (No. 53).** Firefox has renamed two colors of containers: `toolbar` → `gray`,
`turquoise` → `cyan`. The former names are only in backups of versions before 6.

- The migration entry "6" turns them into the new ones, once, when a backup is opened for a restore.

What the user will notice: a container of an old backup keeps its color, and if the browser has it already, a second one is not
created.

**Another container with the same id (No. 80).** The add-on assumed that an id of a backup means the same container in this
profile. In another profile this id is of another container.

- A container the backup describes is looked for only by its name, color and icon. If there is none, it is created. The id is
  not looked at.
- The ids of the backup are converted into the ids of the profile before the values of this profile are added to the data of
  the backup: a local id is not taken for an id of the backup.

What the user will notice:

- the tabs and groups of a backup of another profile no longer open in someone else's container with its cookies;
- the container a restored group or the default group takes from the local settings stays the same;
- if in the user's own profile a container was renamed after the backup, or got another color or icon, a restore creates the
  former container anew, without cookies.

**A container without a description in a backup (No. 82).** The add-on assumed that an id of the file means something in this
profile when there is no description. Backups of versions before 6 do not describe the containers of the pinned tabs, of the
list of exclusions of a group, of the default group, and removed containers.

- The migration entry "6" gives each such container a description: its id for the name, the color `gray`, the icon
  `fingerprint`.
- From there on it goes as any described container: it is taken by its name, color and icon or is created.

What the user will notice:

- after a restore the tabs of different unknown containers sit in different containers, the tabs of one in one;
- a pinned tab, the exclusions of a group and the default group of an old backup no longer get into another container with the
  same id;
- the profile gets containers with an id for a name, one per unknown container; a repeated restore creates no new ones;
- in the user's own profile such a container is created next to the real one, and a pinned tab of it opens a second time.

**A double of a tab at the restore of the profile's own backup (No. 84).** The add-on assumed that the id of the container of a
saved tab can be compared with the id of an open one. For a tab of a temporary and of a removed container the id in the data
names nothing.

- A saved tab and an open one are one tab when they have one address and one container the backup names the tab by: its own
  container as it is, all the temporary ones are one, and in the place of a container that is gone the one the settings of the
  group give. The pinned tabs were compared this way already, now there is one rule.

What the user will notice: the profile's own backup restored with the clearing does not open a tab of a temporary container and
a tab of a container that was removed a second time.

**The temporary containers after the clearing of the add-on (No. 62).** The add-on assumed that the title of the temporary
container changes only through the setting, and the containers are renamed together with it. The clearing wipes the setting past
this way, and the add-on tells a temporary container only by its name.

- The clearing itself renames the temporary containers to the title of a new install, before it wipes the data. A restore with
  the clearing goes the same way.

What the user will notice: after the clearing of the add-on a temporary container with a title of the user's own stays a
temporary one, does not appear in the lists of ordinary containers and is removed when no tabs are left in it.

**The list of containers was not read (No. 101).** The add-on assumed that an empty list of containers means "the browser has no
containers". A refusal of the browser to read the list gave the same empty list.

- The add-on reads the containers, the colors and the icons again, for up to 30 seconds, and does nothing before the answer: no
  cleaning of the groups, no sync, no listeners. If it did not get the answer, it does not start. The list of extensions is
  read the same way, with the same limit.
- A page of the add-on waits the same way.

What the user will notice:

- the groups, the default group and the tabs of the archives do not lose their containers for a refusal of the browser, and the
  loss does not go into the cloud;
- while the browser refuses, the add-on does not work: the button and the pages wait. When the browser has answered, the start
  goes on as usual;
- if the browser has not answered within 30 seconds, the add-on does not start until a restart, and the saved errors have the
  cause.

**The container of a group is renamed into a temporary one (No. 96).** The add-on assumed that a container the browser knows by
its id is an ordinary one. A container that was given the name of a temporary one stayed in the keys of the group by its id,
though the data names any temporary container by the one record `temporary-container`.

- The cleaning of containers takes such a container as a removed one: a group and the default group lose it, a saved tab of an
  archive is named by the temporary container.
- A group that itself opens tabs in a temporary container stays as it was.

What the user will notice:

- right after the renaming the group has no container and no catching by it, the button and the menu show the name of the group
  without a container; before, this happened silently, after a restart;
- the new tabs of the group no longer open in one container the add-on counts as a temporary one;
- a backup does not name a container without a description.

**A tab created in a group without its settings (No. 97).** The add-on assumed that everyone who creates a tab in a group passes
the settings of the container of the group with it. The stand-in tab of a group that became empty and the help page of the
notification of a conflict of containers went without them and were born past the rule "the container of a tab in a group".

- Both places pass the settings of the group, as the rest do.
- The sync does not pass the settings, and this is left so on purpose (No. 104): a tab from the cloud is created in the
  container the cloud names.

What the user will notice: the empty tab the add-on opens in a group with a container that became empty is in this container at
once and is not reopened at the first navigation.

**A tab from the cloud and the container of the group (No. 104).** The edit of No. 97 at first made the sync create a tab by the
settings of the group too. The device that created the tab not where the cloud had named it uploaded this divergence, and the
device where the original tab is in use answered with a copy, round after round.

- The sync creates a tab in the container the cloud names, as before the edit of No. 97.

What the user will notice:

- tabs do not pile up, the gist is not uploaded in a circle;
- a tab from the cloud is created in the container the cloud names. For a group that does not change the containers of tabs
  this is the container of the tab itself, and it stays in it (No. 107). For a group that does, the cloud names the container of
  the group (No. 108).

**The conflict page with the temporary container of a group (No. 98).** The add-on assumed that the container in the address of
the conflict page is a container of the browser. For a group with a temporary container the record `temporary-container` stands
there, and the page handed it to the browser.

- For this record the page loads the address in its own tab: it is open in a temporary container already.
- For the containers of the browser the page asks the browser at every check, as before (No. 105): the module of containers does
  not suit it, a page in a container does not get the updates of the background.

What the user will notice: the button of the temporary container on the conflict page opens the address, there is no window with
an error. The temporary container on the page is named by the default translation and has no icon, as before.

**"Exclude the container" on the conflict page (No. 99).** The add-on assumed that the button "Open in the other container" and
the box "Exclude the container for the group" on the conflict page always work. The rule of the container reads the exclusions
only of a group with the option "change the container if it is another one" on, and takes back a tab of another container without
an exclusion.

- The page shows the box of the exclusion only to such a group, and keeps the button of the other container active only with
  this box ticked.
- The page looks at the option of the group at every check, not once at the opening.

What the user will notice:

- for a group with the option off the page has no box "Exclude…", the button of the other container is inactive;
- for a group with the option on the button of the other container can be pressed only together with the box, and the address
  after that stays in the chosen container;
- the choice on the page no longer diverges from where the tab opened.

**The new look of a container in a plugin and on the open pages (No. 100).** The add-on assumed that the look of the container
of a group changes only together with the keys of the group. A container can be renamed or recolored, and then the group is the
same, but has to be shown differently.

- At any change of the look of a container the add-on tells of its groups as updated, as after the removal of a container: a
  plugin gets the container as it is now.
- An open page of the add-on updates the container of all the tabs it shows.

What the user will notice:

- the button of the plugin "Create new tab" has the new name, icon and color of the container at once, without a switch of the
  group;
- in the open popup, manager and sidebar all the tabs have the new look of the container: those of groups, of archives and
  without a group.

**The open dialog of a group and a removed container (No. 106).** The add-on assumed that the copy of the group in the open
dialog is true while it is open. A container could be removed or renamed into a temporary one: the storage was cleaned, the copy
was not, and the save of the dialog brought the container back.

- The dialog cleans its copy at the same event and by the same function as the storage.
- The snapshot the dialog compares the copy with is cleaned the same way: a key the user did not touch does not go into the
  save.

What the user will notice: after the removal of a container the open dialog of a group shows "No container", not an empty field;
the save of the dialog of the default group does not bring the removed container back into the settings, and new groups are
created without it; a container the group got after the removal is not overwritten by the save of the dialog.

**The save of the default group.** Came out of the analysis of No. 106 and is wider than containers. The add-on assumed that the
setting of the default group does not change while its dialog is open. The dialog wrote it whole and overwrote everything that
had changed in this time.

- The dialog hands over only the keys the user changed, and the background lays them over the setting as it has become by that
  moment. An ordinary group is saved this way already.
- The dialog does not change its copy by itself: the box of the export to the bookmarks is shown unticked without the
  permission, and only a click changes the key.

What the user will notice:

- what the default group got while its dialog was open stays after the save of the dialog: keys from the cloud, the absence of a
  removed group or container;
- a save of the dialog without edits changes nothing, without the permission for bookmarks too: before, it turned off the export
  to the bookmarks of the group.

**A save of a group without dead references.** The add-on assumed that only live references come into the save of a group. The
dialog saves what it held from the moment of the opening, and could send a container or a group that is already gone.

- The save of a group and of the default group in the background removes a container and a group that are gone from what was
  sent.
- A restore of a backup removes by the same function a reference to a group it does not bring, of the default group too: before,
  that one was skipped (No. 79 in `BUGS.md`).

What the user will notice:

- a group chosen in an open dialog and removed before the save does not get into the settings;
- after a restore of a backup without one of its groups new groups are not born with a reference to it.

**Two equal containers in a sync (No. 102).** Containers with one name, color and icon are one container to a backup and to the
cloud. When the data comes back, a restore took the first of them, and a sync the last one.

- A sync takes the first one, as a restore.

What the user will notice: a group that opens tabs in the first of the equal containers stays in it after a sync. A group that
named the second one names the first one after a sync or a restore, as before at a restore.

**A group that does not change the containers of tabs (No. 107).** The add-on assumed that a tab without a container in a group
with a container is new, and has to be moved into the container of the group. Such a tab can be a long-standing one: opened
before the group was given a container, come from the cloud, from a backup, from an archive, opened by a link from a page
without a container.

- The add-on tells a new tab from an open one, and there are two questions about the container: which container a new tab must
  have and whether an open one may stay in its own.
- A new tab without a container gets the container of the group, as before: when the add-on creates it — at once, when the
  browser does — at the first request.
- A group with the option "change the container if it is another one" off does not touch an open tab, a tab without a container
  included. A group with the option on works as before.
- A tab of the browser is new when it has no opener, no container, no group in its session, and was born not on an address of
  the web. A pinned tab and a tab created while the add-on was starting are open ones. A tab opened by a page the browser
  creates in the container of this page and with an opener; a Ctrl+T tab without a container and without an opener (measured by
  three tests in `test-addon`).
- A tab stays new until a page of the web has loaded in it. What it shows before that does not matter: an empty page, the
  settings of the browser or a page of an extension that has replaced the new tab page.
- A group decides only for a tab with an address `http` or `https`: the add-on does not see other loads and cannot move such a
  tab. A tab of another address stays in its container, and a page of the browser (`about:`, but for the empty pages) is created
  without a container.
- A tab of the source code of such a page (`view-source:`) is a tab of this page, there is no special case for it.

What the user will notice:

- in a group with a container and the option off a long-standing tab without a container is no longer closed and opened anew in
  the container of the group: not at a navigation, not at F5, not at a move into the group. The login on the sites in it is not
  lost;
- a link opened in a new tab from a page without a container opens without a container in such a group;
- a saved tab without a container comes back without a container: from a backup, from an archive, after the undoing of the
  removal of a group, from a closed window. A sync creates it the same way, the result no longer depends on the way;
- a Ctrl+T tab and a tab created by a button of the add-on get the container of the group, as before; a Ctrl+T tab also when an
  extension replaces the new tab page;
- an empty new tab moved into a group is not opened anew at the move: it gets the container of the group at the first navigation
  to a site;
- a page of an extension, `data:` and `file:` of a group with the option on are no longer recreated in the container of the
  group at a move into the group and are not created in it from a backup or an archive: they stay in their own;
- a tab of the source code of a page, in a group that reopens it, becomes at F5 an ordinary page in the container of the group,
  as before;
- whoever expected the long-standing tabs without a container to pass into the container of the group by themselves turns the
  option on.

**A copy of a tab the group moved into its container (No. 108).** The sync assumed that a tab on two devices stands in one
container. A group with the option on moves a tab into its container at its next request, on each device at its own time: on one
the tab is in the container of the group already, on another not yet.

- A device uploads a tab under the container the group gives it, not the one it stands in: the cloud holds the state the group
  demands.
- The sync takes a tab of the cloud and a tab of the device with one address for one tab when the group gives both one
  container. So the device where it is not moved yet finds its own tab too.
- The rule of the container is one for the add-on and for the sync.

What the user will notice:

- a tab that on one device still stands in the former container is created on another one in the container of the group at once;
  there are no copies, and no tab is opened anew because of this;
- the gist is not uploaded because of such a tab.

**The new tab page in the cloud (No. 109).** The sync assumed that a tab created by an address of the cloud shows this address.
The tab of a new window, `about:home`, another device can create only as the new tab page, `about:newtab`: the addresses differ,
and each device answered with one more tab, round after round.

- `about:home` and `about:newtab` go into the cloud under one address, `about:newtab`. `about:blank` goes as it is.
- For a tab of the cloud `about:newtab` the pair is an `about:home` or `about:newtab` of the device. There is no pair — the
  device opens its own new tab page. For a tab `about:blank` the pair is only an `about:blank`.
- A device where an extension has replaced the new tab page counts a tab with its address as such a page too. It takes the
  address from the browser when the add-on has the permission `browserSettings`, and without it learns it by a probing: once per
  session of the browser it opens and closes a pinned tab without an address.

What the user will notice:

- empty tabs do not pile up in a group, the gist is not uploaded because of them;
- a new tab of one device opens on another one as its new tab page, whatever it is there;
- without the permission `browserSettings`, at the first sync after the start of the browser a pinned tab flashes on the tab
  strip.

**The only tab of a window and the group (No. 110).** The add-on assumed that the answer of `tabs.move` names every tab that
after the call stands where it was asked to. A tab that is alone in its window the browser does not move and does not name in
the answer, though it is in place. The move into a group wrote the group only to the tabs of the answer.

- The move of the add-on itself brings such a tab back into the answer: it stands where it was asked to.
- A tab the browser refused to move across the border of the pinned ones is not brought back into the answer: it is not in
  place.

What the user will notice:

- "create a group" in the popup in a window with one tab: the tab is in the new group;
- with the setting "create a group for a new window" the tab of a new window is a tab of the new group; when the default group
  has a container, the first site in it opens in it;
- a tab that is alone in its window is moved into the group of this window from the popup and from the menu of the tab.

## Capabilities

### New Capabilities

None.

### Modified Capabilities

- `containers`: twelve new requirements — foreign data names a container of the browser by its description, in one order; the
  clearing of the add-on keeps the temporary containers temporary; the add-on waits for the containers of the browser until it
  answers; a container that became a temporary one leaves the groups; an open tab of a group stays in its container unless the
  group reopens it; a new tab without a container gets the container of the group; a group decides only for a tab with an
  address of the web; a tab created in a group gets its container by its settings; the conflict page opens its address in a
  temporary container and offers only what the settings of the group allow; the new look of a container reaches everyone who
  shows it; an open dialog of a group follows the containers.
- `addon-data`: six new requirements — a group names only a group there is; a restore passes with a container of another version
  of the browser and does not create it twice; the migration of a backup gives the colors of containers their current names; a
  restore does not take a container by its id; the migration describes every container a backup names; a restore takes the open
  tab a saved one names. Four requirements change: two scenarios about a pinned tab of a container without a description, the
  words about what the migration does not add to a file, and the cases when a tab of an archive is left without a container.
- `cloud-sync`: five new requirements — the cloud keeps the description of a container, a device does not rewrite it; a tab from
  the cloud opens in the container the cloud names; of the containers of one look a sync names the first; the cloud names a tab
  by the container its group gives it; the new tab page has one address in the cloud.
- `test-browser`: four new requirements — the stub tells the colors and icons of containers, and `create` takes them and refuses
  the rest, but for two former names of colors; the settings of the browser follow its preferences; a tab created without an
  index lands by what the tab strip shows; the stores are named as the browser of the profile names them. One requirement
  changes: `profile.cookieStore` is added to the table of tools of the scenario about a call of a wrong form.
- `settings`: a new requirement — the default group is saved by the keys the user changed.

## Impact

- Code: [containers.js](/addon/src/js/containers.js), [extensions.js](/addon/src/js/extensions.js),
  [groups.js](/addon/src/js/groups.js), [utils.js](/addon/src/js/utils.js),
  [open-in-container.js](/addon/src/help/open-in-container.js),
  [tab-groups.mixin.js](/addon/src/js/mixins/tab-groups.mixin.js),
  [edit-group.vue](/addon/src/components/edit-group.vue),
  [context-menu-tab-new.vue](/addon/src/components/context-menu-tab-new.vue),
  [default-group.mixin.js](/addon/src/js/mixins/default-group.mixin.js),
  [cloud.js](/addon/src/js/sync/cloud/cloud.js),
  [background.js](/addon/src/background.js), [tabs.js](/addon/src/js/tabs.js), [cache.js](/addon/src/js/cache.js),
  [windows.js](/addon/src/js/windows.js), [migrations-main.js](/addon/src/js/migrations-main.js),
  [addon-data.js](/addon/src/js/addon-data.js).
- The browser stub: [browser-stub.js](/browser-stub/browser-stub.js) — `getSupportedColors` and `getSupportedIcons`, all the
  settings of `browserSettings`, the place of a tab without an index, the names of the stores by the browser of the profile and
  the tool `profile.cookieStore`.
- Tests: [containers.test.js](/addon/test/containers.test.js), [addon-data.test.js](/addon/test/addon-data.test.js),
  [cloud-sync.test.js](/addon/test/cloud-sync.test.js), [settings.test.js](/addon/test/settings.test.js),
  [browser-stub.test.js](/browser-stub/browser-stub.test.js), [groups.test.js](/addon/test/groups.test.js) and a new
  [tabs.test.js](/addon/test/tabs.test.js): No. 110 has no spec, these are promises of the modules.
- Facts of the browser: a new round in `test-addon` and four tests in the round [round-21.js](/test-addon/tests/round-21.js),
  four new facts in [BEHAVIOR-CREATE-TABS.md](/docs/BEHAVIOR-CREATE-TABS.md) and one in
  [BEHAVIOR-OPENER.md](/docs/BEHAVIOR-OPENER.md); three tests in the round [round-45.js](/test-addon/tests/round-45.js) and a
  new fact in [BEHAVIOR-MOVE-TABS.md](/docs/BEHAVIOR-MOVE-TABS.md).
- Docs: [DESIGN-GROUPS.md](/docs/DESIGN-GROUPS.md), [DESIGN-CLOUD-UPLOAD.md](/docs/DESIGN-CLOUD-UPLOAD.md),
  [DESIGN-DATA.md](/docs/DESIGN-DATA.md), [DESIGN-MODULES.md](/docs/DESIGN-MODULES.md),
  [DESIGN-SETTINGS.md](/docs/DESIGN-SETTINGS.md), [DESIGN-PARAMS.md](/docs/DESIGN-PARAMS.md),
  [DESIGN-EVENTS.md](/docs/DESIGN-EVENTS.md), [DESIGN-CACHE.md](/docs/DESIGN-CACHE.md),
  [browser-stub/README.md](/browser-stub/README.md), [addon/test/README.md](/addon/test/README.md).
- The data format and the format of the gist do not change. The migration entry "6" is extended: version 6 is not published.
- `BUGS.md`: the records No. 53, 62, 66, 80, 82, 84, 86 and 110 are moved here, into the section Bugs.

## Bugs

The records are as they were when the bug was found, together with the hypotheses and the open questions. The state of each bug
is in the table of the section Why, the decision in `design.md`.

### No. 86. An icon or a color of a container the browser does not know brings down the sync and the restore of a backup

[major] ✅ (on the stub)

A container of the cloud or of a backup is created with its icon and color as they are (`syncContainers` in
[cloud.js](/addon/src/js/sync/cloud/cloud.js), `Containers.findExistOrCreateSimilar`). A browser that does not know such an icon
or color refuses: the icon `robot` is in Firefox 162 and is not in 161, the add-on supports both.

What the user sees:

- the sync fails with `Invalid icon robot for container` at every attempt, while the cloud has such a container;
- the restore of a backup with the clearing: the storage is wiped already (`clearAddon(false)` goes first), the creation of the
  container throws, the next start is a new install: the groups and the settings are gone.

Repro on the stub: `sandbox/containers-fixes/probe.test.js`, lines 3: 0 keys in the storage after the restore, two syncs in a
row with one error. The refusal in a real Firefox is not checked, it is taken from the stub.

Hypothesis: at a refusal create the container with an ordinary icon and color; do everything that can refuse before the
clearing.

### No. 53. A backup with the former names of colors of containers creates the container anew at every restore

[minor] ✅ (by the sources of Firefox), 🧪 not checked in the browser

Firefox has renamed the colors of containers: `gray` instead of `toolbar`, `cyan` instead of `turquoise`, `violet` is added. The
new names already stand in the sources of Firefox 153, the minimum version of the add-on (the tag `FIREFOX_153_0_RELEASE`:
`ContextualIdentityService.sys.mjs`, `ext-contextualIdentities.js`), and in 160. The API still takes the former names
(`CONTAINER_COLOR_ALIASES`, `resolveContainerColor`), but gives the new ones already: `create({color: 'toolbar'})` returns a
container with `color: 'gray'`. In which version the names changed was not found out: not later than 153.

So every browser the add-on 6 works on gives the new names, and there is no divergence between two devices in a sync: the cloud
appeared in 6. The former names are left in the files of backups made on Firefox before the renaming.

The add-on compares containers by the name, the color and the icon (`Containers.findExistOrCreateSimilar`): the backup holds
`toolbar` or `turquoise`, the live container is called `gray` or `cyan`. There is no match, and every restore of such a backup
creates the container anew, with the same name and icon.

🧪 To check in the browser: what `contextualIdentities.query({})` gives for a container created with `turquoise`.

Hypothesis: bring the color to one name before the comparison: `toolbar` → `gray`, `turquoise` → `cyan`.

### No. 66. A backup with an empty description of a container is not restored, with the clearing the data of the add-on is wiped

[major] ✅ (on the stub)

Former builds of 6 put into a backup file an empty description for a container that is gone:
`"containers": {"firefox-container-N": {}}`. So it came out for an open tab in a container an extension had removed, and for the
tabs of an archive. New files do not hold this: `AddonData.load` describes only the containers there are. Files saved already
are left.

At a restore `restoreBackup` calls `Containers.findExistOrCreateSimilar(id, {}, …)` for the container of a tab. The empty object
is taken for a description of a container, there is no similar one, and `contextualIdentities.create` gets `name`, `color` and
`icon` with the value `undefined`. The browser refuses by the schema.

What the user sees:

- the restore fails, the options page shows the loading without an end, the add-on is blocked until a restart of the browser;
- with the clearing the storage is wiped already by this moment (`clearAddon(false)` goes first), and the next start is a new
  install: the groups and the settings are gone;
- a repeat with the same file fails the same way, until this group is unticked in the dialog.

Repro on the stub: `sandbox/containers-fixes/empty-description-probe.test.js` — the storage had 38 keys, it became 0,
`contextualIdentities.create` was called with `{}`. The refusal of `contextualIdentities.create` in a real Firefox is not
checked, it is taken from the stub.

Hypothesis: a restore does not count an empty object as a description.

### No. 80. The restore of a backup takes another container with the same id

[major] ✅ (on the stub)

`Containers.findExistOrCreateSimilar` ([containers.js](/addon/src/js/containers.js)): when this profile has the id of the
backup, it is taken, and the name, the color and the icon of the description are not compared. The ids in different profiles
coincide: `firefox-container-6` is Work of one, Personal of another. So it was in 5.3.1 too.

What the user sees: the tabs and groups of Work after a restore on another computer open in Personal, with its cookies. The
pinned tabs of the backup too: their container is looked for by the same function.

Repro: the profile has a container Personal with the id `firefox-container-6`, the backup describes Work under this id. Restore:
the group and its tabs have Personal, Work is not created. For a pinned tab on the stub:
`sandbox/containers-fixes/probe.test.js`, lines 2, "another container under the same id".

Open question: in the user's own profile the container could have been renamed after the backup, and then the id is truer than the
name. A rule is needed when to trust the id and when the description.

### No. 82. The tabs of different unknown containers are restored into one common temporary one

[minor] ✅ (on the stub)

In a backup the tab A of a group that is not archived has the container `firefox-container-97`, the tab B
`firefox-container-98`, the file has no descriptions of either, the group leaves the tabs their containers
(`ifDifferentContainerReOpen` is off). Before the rule "the container of a tab with a removed id is decided by the settings of
the group, and where they leave it, it is a temporary one" ([DESIGN-GROUPS.md](/docs/DESIGN-GROUPS.md) §9) A and B opened in two
different temporary containers. Now in one.

Why: `restoreBackup` calls `Groups.replaceGoneContainers`, and it gives both tabs the same `TEMPORARY_CONTAINER`. The former ids
are lost, and `Tabs.reconcile` (`findExistOrCreateSimilar`) creates one temporary container for them.

What the user sees: tabs that lived in different containers get common cookies.

Repro on the stub: `sandbox/agents/containers-review/probe.test.js`, the probe B.

The same rule for an archive errs the other way ✅ (by the code): each tab with `TEMPORARY_CONTAINER` gets a temporary container
of its own at the opening (`Tabs.create`), and two tabs of one unknown container end up in different ones.

Hypothesis: one unknown container — one temporary one. Leave a restored group that is not archived the dead id when the group
leaves the tab its container: `findExistOrCreateSimilar` will create a temporary one per id, as before. For an archive the tab
has to remember which container it was from.

### No. 84. The restore of the profile's own backup with a tab of a removed container open gives a double of the tab

[minor] ✅ (by the code)

An open tab of a group lives in a container that is already gone
([BEHAVIOR-CREATE-TABS.md](/docs/BEHAVIOR-CREATE-TABS.md) §60, §72). It goes into the backup file with the container the
settings of the group give, or with the temporary one ([DESIGN-GROUPS.md](/docs/DESIGN-GROUPS.md) §9; `AddonData.load` →
`Groups.replaceGoneContainers`). At a restore `Tabs.reconcile` looks for the live tab by the address and the container: the live
one has the former, removed id, the saved one the replaced one. There is no match, and the tab is created anew.

What the user sees: after the restore of a backup made in this same profile there are two such tabs: the former one and a new
one, in a container by the same settings of the group or in a temporary one.

Hypothesis: compare a live tab of a removed container by the same rule of replacement as at the saving.

### No. 62. The clearing of the add-on leaves temporary containers with the user's title as ordinary containers

[minor] ✅ (the restore on the stub, the clearing by the code)

The add-on tells a temporary container by its name: the title of the setting `temporaryContainerTitle` and the number of the
container ([containers.js](/addon/src/js/containers.js), `isTemporary`). The clearing of the add-on (`clearAddon`,
[background.js](/addon/src/background.js)) wipes the setting and does not touch the containers of the browser. After the reload
the title is again the one of a new install, and the containers with the former title no longer count as temporary:
`Tabs.removeUnusedTemporaryContainers` at the start does not remove them, in the lists of containers they stand as ordinary
ones. With the title of a new install there is no bug: the names coincide, and the start removes the unused ones.

Two ways:

- the clearing of the add-on from the options page;
- a restore of a backup with the clearing, when the backup has no `temporaryContainerTitle`: "General" is unticked in the
  dialog. With the title in the backup the containers are renamed (`restoreBackup` →
  `Containers.updateTemporaryContainerTitle`).

Repro: set the title `Tmp`, open a tab in a temporary container (`Tmp 6`), restore a backup with the clearing with "General"
unticked. After the start the container `Tmp 6` is in place and is not temporary. On the stub:
`sandbox/settings-module/restore-temporary-title-probe.test.js`.

Hypothesis: the clearing deals with the temporary containers itself while it still knows their title: removes them or renames
them to the title of a new install.

### No. 96. The container of a group is renamed into a temporary one: the group goes on naming it by its id

[minor] ✅ (on the stub)

`newTabContainer` and `catchTabContainers` of a group name `firefox-container-6`, the container `Work`. The user renamed it to
the name of a temporary container, the title and the number `6`. The add-on knows such a renaming: it shows a notification and
sends the event `removed` ([containers.js](/addon/src/js/containers.js), `onUpdated`).

The cleaning `Groups.replaceGoneContainersInStorage` ([groups.js](/addon/src/js/groups.js)) is subscribed to `removed`, but it
changes nothing: the browser has a container with this id, it has only become a temporary one. The keys of the group keep the
real id of a temporary container, though in the data `temporary-container` has to stand in its place.

What the user sees:

- in the settings of the group the list "open in a container" is empty, the icon of the container of the group in the popup and
  in the manager is broken;
- all the new tabs of the group open in this one container, not each in a temporary one of its own;
- after a restart the add-on removes the container as an unused temporary one, and the group is silently left without a
  container;
- a backup names this id without a description: temporary containers do not get into `containers`. In another profile such an id
  is read as an id of that profile, and the group gets another container;
- a sync in the same situation replaces the id by `temporary-container`: the two ways of the data diverge.

Repro on the stub: `sandbox/container-hunt/live/probe.test.js`, the test D; `sandbox/container-hunt/data/restore.test.js`, P2;
`sandbox/container-hunt/data/sync.test.js`, S4.

Hypothesis: when a container becomes a temporary one, the keys of the groups and of the default group get `temporary-container`,
as tabs do at the saving.

### No. 97. A tab created in a group without its settings stays without the container of the group

[minor] ✅ (on the stub)

`Tabs.create` ([tabs.js](/addon/src/js/tabs.js)) asks the rule of the container of the group only when it was given the settings
of the group together with the tab (`Groups.getNewTabParams`). Two places do not give them:

- `createTempActiveTab`: the tab the add-on opens in a group that became empty gets only `groupId`;
- the sync ([cloud.js](/addon/src/js/sync/cloud/cloud.js)): a tab from the cloud is given only `groupId` before
  `createMultiple`. The restore of a backup, the undoing of the removal of a group and the unarchiving pass the settings of the
  group.

What the user sees:

- in a group with the container `Work` an empty tab appears without a container; at the first navigation it is closed and opened
  anew in `Work`;
- a tab without a container that came from the cloud into a group with a container is created without a container, though the
  same data through a restore gives `Work`. The user opens it, it is reopened in `Work`. If another device has changed the cloud
  before the sync of this device, the sync finds no pair: the tab stays both in `Work` and without a container, on the device and
  in the cloud.

Repro on the stub: `sandbox/container-hunt/live/probe.test.js`, the test G; `sandbox/container-hunt/data/sync.test.js`, S2 and
S3.

Open question: the sync could have left the container of a tab as the cloud names it on purpose. If the settings of the group are
simply passed, the tab on the device and in the cloud diverge by the container already at the creation.

### No. 98. The page of a conflict of containers shows an error when the container of the group is a temporary one

[minor] ✅ (by the code), ⚠ the refusal of the browser to this string is not measured

A group has `newTabContainer: 'temporary-container'`. Another extension twice within 10 seconds opens one address without a
container, and the add-on shows the conflict page ([open-in-container.js](/addon/src/help/open-in-container.js)) with
`destCookieStoreId=temporary-container`. The page itself is open in a real temporary container.

The button "Open in…" compares the container of its tab with `temporary-container`. They are not equal, and the page itself calls
`browser.tabs.create` with `cookieStoreId: 'temporary-container'`. The browser has no such container: this is a record of the
data of the add-on, only `Tabs.create` of the background makes a real container of it. The same at the automatic opening, when
the other extension was turned off or the second container is gone.

What the user sees: a window with an error and a disabled button, the page does not open. The container on the page is named by
the default translation, not by the title of the settings, and has no icon.

So it was in 5.3.1 too.

Hypothesis: the page does not create the tab itself but asks the background, which knows the rule of the temporary container.

### No. 99. The page of a conflict of containers: "exclude the container" changes nothing with the reopening off

[minor] ✅ (on the stub, the probe repeats the calls of the page)

A group has the container `Work`, the option "reopen a tab of another container" is off. The conflict page then appears only for
a tab without a container and offers to exclude "no container" for this group.

The user ticks the box and presses "Open without a container". The exclusion is written into the group, but
`Tabs.getNewTabContainer` ([tabs.js](/addon/src/js/tabs.js)) looks at the exclusions only with the option on. The tab is again
reopened in `Work`, the page is not shown a second time.

What the user sees: they chose "without a container", the page opened in `Work`. The group is left with an exclusion that affects
nothing and is not seen: the list of exclusions in the settings of the group is shown only with the option on.

Open question: with the option on, the button "Open in the other container" without the box also returns the tab into the
container of the group. Perhaps it is meant so, but then the button must not be active.

Repro on the stub: `sandbox/container-hunt/live/probe.test.js`, the test B.

### No. 100. A container was renamed or recolored: a plugin and the open pages show the former look

[minor] ✅ (the plugin on the stub, the pages by the code)

When the name of a container changes, `Groups` ([groups.js](/addon/src/js/groups.js), `addListeners`) redraws the button of the
add-on and the menu of the groups with this container. To a change of the color and the icon it does not react. Of the rest who
show the container not all learn of the change:

- nothing comes to the plugin "Create new tab": `External` ([external.js](/addon/src/js/external.js)) sends `group-updated` only
  at an event of the groups, and there is none here. At the removal of a container the plugin is told;
- the open popup, manager and sidebar update the container only of the tabs of groups that are not archived
  ([tab-groups.mixin.js](/addon/src/js/mixins/tab-groups.mixin.js), `onChangedContainers`). Tabs without a group and tabs of an
  archive are left with the former look.

What the user sees: the button of the plugin has the old name and color of the container until the group is switched; in the open
manager some of the tabs have the new name of the container, some the old one.

Repro on the stub: `sandbox/container-hunt/live/probe.test.js`, the test E.

### No. 101. The list of containers was not read at the start: the groups lose their containers for ever

[major] ✅ (the consequence on the stub), ⚠ that `contextualIdentities.query` refuses at the start in Firefox is not measured

`loadContainers` ([containers.js](/addon/src/js/containers.js)) catches the error of the read and gives an empty list, the start
goes on. The cleaning at the start (`Groups.replaceGoneContainersInStorage`) counts all the containers as removed and saves this.
The next sync takes the loss into the cloud.

What the user sees: all the groups and the default group have lost the container, the catching by containers and the exclusions,
on all the devices. The tabs of the archives become tabs of the temporary container (by the code).

[DESIGN-GROUPS.md](/docs/DESIGN-GROUPS.md) §8 names the case "the list of containers was not read", but only as a reason not to
remove tabs. Nothing is said there about the keys of the groups.

Repro on the stub: `sandbox/container-hunt/data/unreadable.test.js`, the read is replaced by an error.

Hypothesis: when the list was not read, the cleaning at the start does not go: the add-on does not know which containers are
gone.

### No. 102. Two equal containers: a restore takes the first one, a sync the last one

[minor] ✅ (on the stub)

The profile has two containers with one name, color and icon, `firefox-container-6` and `firefox-container-7`.
`Containers.findExistOrCreateSimilar` takes the first one, as [DESIGN-GROUPS.md](/docs/DESIGN-GROUPS.md) §10 says. The sync turns
the map of containers over ([cloud.js](/addon/src/js/sync/cloud/cloud.js), `syncContainers`), and the last one is left. The risks
of `design.md` say "as in the sync too", this is wrong.

What the user sees:

- after a sync a group that named the first container names the second one;
- the profile's own backup with the clearing: a tab of the second container opens once more in the first one, the former one
  stays.

That equal containers are one to the add-on is declared as intended
([DESIGN-CLOUD-UPLOAD.md](/docs/DESIGN-CLOUD-UPLOAD.md) §5). Only the choice between them diverges.

Repro on the stub: `sandbox/container-hunt/data/sync.test.js`, S1; `sandbox/container-hunt/data/restore.test.js`, P3.

### No. 104. A sync multiplies a tab that on another device stands not in the container of its group

[major] ✅ (on the stub)

Brought in by the edit of No. 97: the sync creates a tab from the cloud by the settings of the group, not in the container the
cloud names.

A group has the container `Work`. On the device B a tab without a container is open in it, and it is in use: active in its window
or used after the last sync. Such a tab is a common thing: the group was given the container when the page was open already, and
the tab stays as it is until the next navigation.

1. B uploads the tab without a container.
2. A creates it by the settings of the group, in `Work`, and by the next sync uploads it with the container `Work`.
3. B compares the tabs by the address and the container (`matchTabs` in [cloud.js](/addon/src/js/sync/cloud/cloud.js)): `Work` of
   the cloud and its own without a container are different tabs. B creates a copy in `Work`, leaves its own, as it is in use, and
   brings it back into the gist.
4. A sees a tab without a container in the gist, there is no pair for it, and creates one more, again in `Work`.
5. And so in a circle: a copy per round on both devices.

What the user sees:

- one and the same page piles up in the group on both computers while the tab on B is in use; the gist is uploaded at every sync;
- the tabs of the group without a container that are not in use on B the sync closes and creates anew in `Work`: the state of the
  page is lost. An options page of the add-on open in such a group is closed the same way.

Repro on the stub: `sandbox/agents-2/two-devices.test.js`, a run with `ROOT` on the present code and on the copy
`sandbox/agents-2/src-before97/`, where the sync gives a tab `groupId` alone. The present code: over four rounds five tabs on B,
four on A, an upload at every sync. The copy: one tab per device, no uploads.

Decision 12 of `design.md`, the requirement "A tab from the cloud opens by the settings of its group" of the spec `cloud-sync`
and [DESIGN-CLOUD-UPLOAD.md](/docs/DESIGN-CLOUD-UPLOAD.md) §7 promise that after one upload nothing moves. This was checked by a
prototype on one device; with a device where the original tab is in use the promise is wrong.

Hypothesis: give the sync back the former creation of a tab, in the container the cloud names. The stand-in tab of an empty group
and the help page of the notification stay by the settings of the group. Then the double of the record No. 97 comes back: once,
when the tab was opened and the cloud has changed in this time.

### No. 105. The conflict page opened in a container does not learn that a container was removed

[minor] ✅ (by the code and a fact of the browser)

Brought in by the edit of No. 98: the page takes the containers from the module of containers, and before it asked the browser at
every check.

The add-on opens the conflict page in the container of the group. A page of the add-on in a container has a `BroadcastChannel` of
its own: the messages of the background do not reach it ([BEHAVIOR-CREATE-TABS.md](/docs/BEHAVIOR-CREATE-TABS.md) §19). The page
reads the list of containers at its load, and the background sends the updates by exactly this channel (`synced` in
[containers.js](/addon/src/js/containers.js)). Its list stays as it was at the opening.

While the page is open, one of the two containers is removed in the settings of the browser. At the return to the page it checks
both containers (`isDepsOk` in [open-in-container.js](/addon/src/help/open-in-container.js)) and before opened the address in the
one left by itself. Now both are in place to it.

What the user sees:

- the page stays with both buttons;
- the other container is removed: its button with the box "Exclude…" gives a window with the error
  `invalid groupId or cookieStoreId`;
- the container of the group is removed: its button loads the address in a tab of a removed container.

Hypothesis: a real id the page again asks of the browser at every check, and from the module takes only what the browser does not
know: the record `temporary-container` and "no container".

### No. 106. The dialog of the default group, open while a container is removed, brings the removed container back into the settings

[minor] ✅ (by the code)

The default group has the container `Work`. Its dialog is open on the options page or in the manager, and at this time `Work` is
removed or renamed into a temporary one.

1. The cleaning removes the container from the groups and from `defaultGroupProps` (`replaceGoneContainersInStorage` in
   [groups.js](/addon/src/js/groups.js)).
2. The dialog at a change of the containers updates only the list to choose from
   ([edit-group.vue](/addon/src/components/edit-group.vue)). Its copy of the group still names `Work`; the field of the choice of
   the container becomes empty.
3. The user saves the dialog. For the default group the changes are counted from a clean group (`triggerChanges`), so
   `newTabContainer` with the removed id is a "change".
4. `saveDefaultGroup` ([default-group.mixin.js](/addon/src/js/mixins/default-group.mixin.js)) writes `defaultGroupProps` whole,
   and the removed id comes back. The cleaning will reach it at the next start or at the removal of another container.

What the user sees:

- the container is removed: new groups are created with an empty field of the container and a broken icon, their tabs open without
  a container;
- the container is renamed into a temporary one: the settings hold the real id of a temporary container, and all the tabs of new
  groups open in this one container.

For an ordinary group only the lists of the catching and of the exclusions come back this way, if they were edited in this same
dialog: an untouched `newTabContainer` does not get into the changes.

Hypothesis: what the dialog saves goes through the cleaning of containers before the write, as a group before the saving.

### No. 107. A group that does not change the containers of tabs moves a tab without a container into its own container

[major] ✅ (by the code and on the stub), so it was in 5.3.1 too

A group has the container `Work`, the option "change the container if it is another one" (`ifDifferentContainerReOpen`) is off.
The group has two tabs: one in `Work`, the second one without a container, opened before the group was given the container.

The rule of the container `Tabs.getNewTabContainer` ([tabs.js](/addon/src/js/tabs.js)) with the option off leaves a tab of
another container as it is, and sends a tab without a container into the container of the group: the rule does not know whether
this is a new tab or a long-standing one. It is asked at the creation of a tab, at a move into a group and at every request of a
tab (`onBeforeTabRequest` in [background.js](/addon/src/background.js)). The same line stands in 5.3.1
(`v5.3.1:addon/src/js/tabs.js`).

What the user sees:

- F5 or a navigation on the tab without a container: the tab is closed and opened anew in `Work`, the login on the site is lost;
- a link opened in a new tab from a page without a container opens in `Work`, though the browser gave it the container of the
  page;
- a tab without a container moved into the group is recreated in `Work`;
- a saved tab without a container comes back into `Work`: from a backup, from an archive, after the undoing of the removal of a
  group, from a closed window. A sync creates the same data without a container;
- a tab from the cloud without a container passes into `Work` at the first request, and the devices diverge: this is the
  remainder of No. 104.

The developer's expectation: the add-on must tell a new tab from an open one. A new tab without a container gets the container of
the group; an open tab a group with the option off does not touch. A tab the browser opened from a page is not new: it stays in
the container of this page.

### No. 108. A sync gives a copy of a tab the group moved into its container

[minor] ✅ (on the stub)

A group has the container `Work`, the option "change the container if it is another one" is on. On the device B a tab without a
container or in the container `Bank` is open in it, opened before the option was turned on, and it is in use. In the gist it
stands in its own container, the device A got it the same.

1. On A the tab is opened, the rule of the group recreates it in `Work`.
2. The sync of A: the record of the group is built of its own tabs, the container is another one, the gist is uploaded with
   `Work`.
3. The sync of B: the tab `Work` of the cloud and its own are different tabs (`matchTabs` in
   [cloud.js](/addon/src/js/sync/cloud/cloud.js) compares the address and the container). A copy is created in `Work`, its own
   stays, as it is in use, and goes into the gist.
4. The sync of A: there is no pair for the tab in the former container, it is created.

What the user sees: two tabs of one address on A and on B, two uploads of the gist. If the tab on B is not in use, B closes it and
creates one in `Work`: there is no copy, the state of the page is lost.

A copy appears also when the cloud did not change between the syncs: it is enough that the tab on B is in use.

Repro on the stub: `sandbox/container-bugs/rule-proto/two-devices.test.js`, the scenes `opened` and `bank` with `OPTION=on` and
`MATCH=exact`.

### No. 109. A sync piles up empty tabs while the tab of a new window is active in a group

[major] ✅ (on the stub), so it is in the present code too, without this change

A new window opens with the tab `about:home` ([BEHAVIOR-CREATE-TABS.md](/docs/BEHAVIOR-CREATE-TABS.md) §26). It stands in a group
on the device B and is active; the group is on the device A.

1. B uploads the tab `about:home`.
2. A creates it from the cloud. `tabs.create` does not take `about:home`, and a call without an address opens the new tab page
   (§16; `prepareUrlForCreate` in [tabs.js](/addon/src/js/tabs.js)): on A this is a tab `about:newtab`.
3. A uploads `about:newtab`.
4. B compares the tabs by the address (`matchTabs` in [cloud.js](/addon/src/js/sync/cloud/cloud.js)): there is no pair for its
   own `about:home`. B leaves it, as it is active, creates `about:newtab` and uploads both.
5. A creates one more `about:newtab`, and so every round.

What the user sees: empty tabs pile up in the group on both devices, one per round of the sync, the gist is uploaded at every
sync. So it goes on while the tab `about:home` is active on B.

A group with a container has no such circle now: the move of the tab of a new window into the group recreates it in the container
of the group, and it becomes `about:newtab`. The edit of the move of decision 20 of `design.md` does not touch an empty new tab,
and the circle appears in such groups too.

Repro on the stub: `sandbox/container-bugs/new-tab-proto/new-tab.test.js`, the scene `home` with `ROOT=../../../` and
`CONTAINER=none`: 7 uploads over 4 rounds. The test in [cloud-sync.test.js](/addon/test/cloud-sync.test.js), "The cloud names the
tab of a new window as another device created it", is red.

The developer's expectation: a tab goes into the cloud as it is on the device; the device that gets it decides itself how to
create it and how to compare it with its own.

### No. 110. The only tab of a window does not get into a new group

[major] ✅ (in the browser and on the stub)

A window has one tab. In the popup a group is created with the tabs of this window.

1. [add](/addon/src/js/groups.js#L464) takes the tabs of the window and calls [move](/addon/src/js/tabs.js#L1305).
2. `move` puts the tab into its own place: [resolveMoveIndex](/addon/src/js/tabs.js#L1459) gives the index of the first tab being
   moved.
3. The only tab of a window the browser does not move and does not name in the answer of `tabs.move` (`ext-tabs.js`; the same on
   the stub, `moveTabs` in [browser-stub.js](/browser-stub/browser-stub.js)). [moveNative](/addon/src/js/tabs.js#L1593) gives an
   empty list.
4. With an empty list `move` does not write the group to the tab.

What the user sees: the group is created and stands in the window, and the tab is left without a group.

By the code it is the same with the setting "create a group for a new window": [onCreated](/addon/src/js/windows.js#L396) calls
`add` for a window with one tab.

Repro: in the browser — the developer, Firefox 163. On the stub: `sandbox/container-bugs/new-tab-proto/debug.test.js`.

Hypothesis: a tab that already stands in its place is moved. `move` must not judge by the answer of `tabs.move` whether the tab
moved.

Found while the test for No. 109 was written.

## Findings

<!-- For the assistant: before any work on this change, read openspec/config.yaml in full: its context and its rules are the user's rules. -->

- [x] ✅ The former color `turquoise` becomes gray, though the browser knows it by the name `cyan`.
  - Firefox has renamed two colors: `toolbar` → `gray`, `turquoise` → `cyan`. The former names are only in old backups.
  - `getSupportedColors` does not have the former names, so by the general rule both colors become the first of the list,
    `gray`. For `toolbar` this is right.
  - For `turquoise` the color is lost. If the profile already has this container with the color `cyan`, a second one, gray, is
    created next to it once.

  Choose the way:
  - [ ] Leave the general rule: an old backup is restored rarely, the extra container is created once, there is no separate
    code.
  - [ ] Turn `turquoise` into `cyan` before the search: one constant and one line.
  - [x] (recommended) Convert both former names once, in the migration entry "6" (the developer).
    - Decision: so it is described. Decision 5 in `design.md`, a requirement of the spec `addon-data`, task group 3. The
      working code does not know of the former names.
- [x] ✅ The empty description of a container `{}` (No. 66) is not fixed by this edit: it has no name, and the browser refuses.
  - Only builds of 6, which are not published, wrote such files. The code of the backup of 5.3.1 puts `undefined` in the place
    of a removed container, and this key does not get into the file.

  Choose the way:
  - [x] (recommended) Close No. 66 without an edit: the users of the published versions have no such files.
    - Decision: closed without an edit.
  - [ ] Do not count as a description what has no name: one condition in [restoreBackup](/addon/src/background.js#L1252).
- [x] ✅ A container the backup does not describe is still taken by its id, and in another profile this can be another container
  (checked on the stub).
  - A backup of 5.3.1 does not describe the containers of the pinned tabs, the excluded containers of a group and removed
    containers. A backup of version 6 describes everything it names.
  - There is no name in such a file, there is nothing to compare with. Whether this is the user's own profile or another one
    cannot be learned from the file.

  Choose the way:
  - [ ] (recommended) Leave it as it is: in the user's own profile a pinned tab of a backup of 5.3.1 opens in its own container.
  - [ ] Do not trust an id without a description: the tab will open in a temporary container, and the exclusion will be gone.
    There will be no cookies of another container, but a restore in the user's own profile will lose the container too.
  - [x] Describe such a container in the migration: its id for the name (the developer).
    - Decision: the former "leave it as it is" is cancelled: the file is counted as a foreign one, and the debt of the past
      versions is carried by the migration. The entry "6" describes every container the file names and does not describe.
      Decision 7 in `design.md`, the requirement "A migration describes every container a backup names" of the spec
      `addon-data`, task group 7. The price in the user's own profile is written in the risks of `design.md`.
- [x] ✅ (recommended) Convert the ids of containers in the data of the backup before the values of this profile are added to
  them.
  - The edit of No. 80 brought in a mistake: [restoreBackup](/addon/src/background.js#L1252) first completes the default group
    and the groups of old backups with the local values, and then changes the ids in all of it together. A local id is taken for
    an id of the backup.
  - Example: the default group opens tabs in `Personal`, the backup describes `Work` under the same id, only the settings are
    restored. The default group passes into `Work` (checked on the stub).
  - Decision: the pass over the containers goes over the data of the backup first, before the local values. Decision 6 in
    `design.md`, two scenarios in the requirement "A restore does not take a container by its id" of the spec `addon-data`, task
    group 6.
- [x] ✅ Two Firefoxes of different versions with one gist multiply a tab if it is worked in between the syncs (checked on the
  stub: over 5 rounds 5 copies on both devices).
  - The new Firefox knows the icon `robot`, the old one does not. The old one changes the icon in the gist, and to the new one it
    is another container already: it creates a copy of the tab, and brings its own, recently used one back into the gist with
    `robot`. The old one changes the icon again, and so every round.
  - The former decision 4 in `design.md`, "what came out goes into the gist", said that the gist does not go in a circle. This is
    true only for a tab that was not used after the last sync.
  - The analysis with the developer is written in `design.md`, the section "The analysis of No. 86": the conditions, the variants
    in order, the runs. The way "do not change the description in the gist" alone does not close the finding: two descriptions of
    the gist that are the same to one browser give the same growth of copies, such a pair is created by the add-on itself, and a
    renaming of an icon by the browser closes the tabs.

  Choose the way:
  - [x] (recommended) Do not change the description of a container in the gist, and compare and create the container by the
    replaced one. A prototype on the stub: there are no copies, the gist is not uploaded in vain, on the new Firefox the container
    and the cookies stay the same.
    - Price: when the old Firefox is updated, the tabs will pass into another container once, and an open tab will get one copy.
    - Decision: the gist is not rewritten; a color or an icon the browser does not know is replaced by the first look of its lists
      that no other description of the same data has. The memory of the sync and the step "the only own container" were made and
      removed by the developer after the review: the balance in favour of simple code. The price of the way stays and is accepted.
      Decisions 2–4 in `design.md`, requirements of the specs `containers` and `cloud-sync`, task group 5.
  - [ ] Leave it as it is: it takes two versions of Firefox, a container with an icon the old one does not know, and a tab in it
    that is worked in.
- [x] ✅ Add tests of the order of the choice: now they pass with broken logic too.
  - Checked by breaking a copy of the code, the tests stayed green: the sorting of the descriptions is removed; with an unknown
    color the known icon is not compared; the looks are gone through in the wrong order for an unknown color; a temporary
    container is taken as an ordinary one.
  - There is no scenario and no test of two equal descriptions under different ids: they get one container.
  - Decision: into [containers.test.js](/addon/test/containers.test.js) are added the scenarios "Two descriptions the browser
    cannot tell apart" in both orders of the data, "Two descriptions that are the same", "A temporary container is not taken" and
    a test of the order of the looks with an unknown color. The code no longer has the comparison of a known icon with an unknown
    color.
- [x] ✅ Remove the field `cloudContainersMap` from [cloud.js](/addon/src/js/sync/cloud/cloud.js): it is filled, but no one reads
  it. It was read by `cloudUnMap`, which the edit of No. 86 deleted.
  - Decision: the field is left and is read again. `cloudUnMap` is brought back, as it was before the edit: by it the sync finds
    the description of a container in the gist. There is no separate map of the descriptions any more.
- [x] ✅ Write into the risks: a device itself changes the description of a container in the gist when a description whose look
  stood before it leaves the gist (checked on the stub on the device that uploads).
  - Example: the device does not know `robot`. The gist has `Work`, orange, `fingerprint` and `Work`, orange, `robot`, for the
    second one `briefcase` is created. The last tab of the first container was closed on the device, and the upload removed its
    description.
  - The first free look for `robot` is `fingerprint` now, and its tabs live in `briefcase`. The next sync without a single change
    uploads the gist with `briefcase` instead of `robot`.
  - When there are two unknown descriptions, `alien` and `robot`, there are two uploads, and between them the tabs of `alien` lie
    in the gist under the description of `robot`.
  - After these uploads all is stable, tabs are not lost. It takes at least two containers with one name and color, one of them
    with an icon the device does not know.
  - There is no edit without a state: the description would have to be held in the gist also after no one names it, and this is the
    same memory, only in the gist.
  - The probe: `sandbox/container-bugs/review-86/description-leaves.test.js`.
  - Decision: accepted as the price of decision 4. Written as the fifth item into the risks of `design.md`, into
    [DESIGN-GROUPS.md](/docs/DESIGN-GROUPS.md) §10 and into [DESIGN-CLOUD-UPLOAD.md](/docs/DESIGN-CLOUD-UPLOAD.md) §5. The code
    does not change.
- [x] ✅ Decide what to do with a file or a gist of version 6 from which the description of a container was removed by hand.
  - Such data does not go through the migration: the entry "6" works only with data before version 6.
  - A sync on such a gist stops with an error without a clear cause: a description that is not there goes into
    `Containers.toSupportedLook`. So it was before this change too.
  - A restore does not fail, but reads such an id as an id of this profile.

  Choose the way:
  - [x] Leave it as it is (the developer).
    - Decision: the add-on does not mend and does not check data edited by hand. The developer's rule: the add-on replaces what is
      lacking when it can work on and this is right by the meaning; to replace what the user or a script of theirs removed is to
      hide a mistake; there is no required key — a refusal; the working code does not carry a mountain of checks of the shape of
      the data. Written in decision 7 and in the risks of `design.md`, in [DESIGN-GROUPS.md](/docs/DESIGN-GROUPS.md) §7.
  - [ ] Refuse at the entry: the check of the integrity counts a container without a description as corrupted data.
  - [ ] Mend at the entry by a function in [addon-data.js](/addon/src/js/addon-data.js) for a file and for the gist.
- [x] ✅ (recommended) Compare a saved tab with an open one by the container as the data names it: ask the rule of the group only for
  a container that is gone.
  - The edit of No. 84 (decision 8) brought in a mistake (checked on the stub): [reconcile](/addon/src/js/tabs.js#L2253) compares
    the tabs by the container the tab would open in by the settings of the group. For a tab of an existing container this gives the
    wrong answer.
  - Example 1: the group reopens tabs in `Work`, "no container" stands among the exclusions, a tab without a container is open in
    the group. The profile's own backup, a restore with the clearing: the tab is open twice. The open tab has the id
    `firefox-default`, and the exclusion works; the saved one has no id, and the exclusion does not find it.
  - Example 2: one address is open in two groups, in the containers `Work` and `Bank`; the group of `Work` reopens tabs in its
    container. A restore with the clearing: the group of `Work` takes the first tab in order, and this can be the tab of `Bank`.
    The tabs change groups, or an extra one appears.
  - The way: the container of a tab for the comparison is the one a backup would save it under. An existing container as it is, a
    tab without a container is "no container", any temporary one is one. The rule of the group is asked only for a container that is
    gone: so the cleaning before the saving replaces it. No. 84 and the double of a tab of a temporary container stay closed.
  - Price: decision 8 changes. An open tab of another container is no longer taken into the group, even if the group would reopen it
    in its container; so it was before the edit of No. 84.
  - The probes: `sandbox/container-hunt/data/restore.test.js` (P1, P1b), `sandbox/container-hunt/data/steal2.test.js`.
  - Decision: so it is done. Decision 8 in `design.md`, the requirement "A restore takes the open tab a saved tab names" of the spec
    `addon-data` with two new scenarios, task group 11.
- [x] ✅ Decide where the loop "read until the browser answers" lives: after No. 101 there are three of them.
  - One is there already, [load](/addon/src/js/extensions.js#L78) in [extensions.js](/addon/src/js/extensions.js). Task group 12
    adds two such ones in [containers.js](/addon/src/js/containers.js): for the containers and for the colors with the icons.
  - Group 12 writes them as decided in the chat: each read with a loop of its own, as in `extensions.js`.

  Choose the way:
  - [ ] (recommended) One function in [containers.js](/addon/src/js/containers.js) for its two reads, do not touch
    [extensions.js](/addon/src/js/extensions.js).
  - [ ] One function in [utils.js](/addon/src/js/utils.js) for all three. The module is shared with the plugins: the developer
    updates its copy.
  - [x] Leave three loops.
    - Decision: there is no common function, there are three loops (the developer). All three are written the same, by a `for` loop
      of 600 attempts: [load](/addon/src/js/extensions.js#L78) is rewritten from a call of itself to such a loop and got the same
      limit.
- [x] ✅ Decide whether to put a check into [create](/addon/src/js/tabs.js#L563): `groupId` without the settings of the group is an
  error.
  - The developer asked to add it together with the edit of No. 97. Before the edit two places were found that it hinders, so No. 97
    is done without it, and the check waits for a decision.
  - [reopenTabsWithTemporaryContainers](/addon/src/js/menus-main.js#L128) recreates tabs of temporary containers together with their
    `groupId` and without the settings of the group. The answer of the rule does not depend on the settings here: a tab of a
    temporary container stays in a temporary one. With the check it would have to read the groups and pass the settings.
  - The migration entry "6" ([migration](/addon/src/js/migrations-main.js#L56)) calls
    [createTempActiveTab](/addon/src/js/tabs.js#L1185) while the storage holds groups of the former format: this is data before
    version 4.0, where the tabs of groups that were not unloaded were only in the data. Such a group may have no container keys. The
    check will throw, `Promise.allSettled` will swallow the error, and the window will be left without the stand-in tab before the
    migration hides its tabs. There is no test of this way.

  Choose the way:
  - [x] (recommended) Without the check. All the places that create a tab in a group already pass the settings. Price: a new place
    that forgets them will stay unnoticed until a tab opens in the wrong container.
    - Decision: there is no check (the developer). The code does not change; decision 12 of `design.md` says that it is not put in.
  - [ ] With the check. `reopenTabsWithTemporaryContainers` reads the groups and passes the settings, and the migration creates the
    stand-in with the settings of the group already converted: for this `createTempActiveTab` has to take them from the caller.
- [x] ✅ Think over whether to compare the tabs in a sync with the settings of the group taken into account (the developer's thought
  after No. 104).
  - Now the sync counts a tab of the cloud and a tab of the device as one by the address and the container (`matchTabs` in
    [cloud.js](/addon/src/js/sync/cloud/cloud.js)). A tab the rule of the group moved into its container is another tab to the sync
    already.
  - Hence the remainder of No. 104: a tab from the cloud without a container was opened, the rule moved it into the container of the
    group — the devices are left with one extra copy each. The cloud does not have to change for this: it is enough that the tab on
    the other device is in use.
  - The thought: take `ifDifferentContainerReOpen` of the group into account at the comparison, so that the tab before and after the
    move is one.
  - What was known: a tab must not be created by the settings of the group with any option, this gives a growth of copies (decision
    12 of `design.md`). A similar comparison in a restore, "by the container the tab would open in", was made and rejected (decision
    8).
  - Decision: the cause is in the rule of the container, not in the sync (the developer). The rule was one for a new tab and for an
    open one, and moved an open tab without a container into the container of the group with the option off too. Now there are two
    questions: a new tab without a container gets the container of the group, and an open one a group with the option off does not
    touch, and its tabs on the devices do not diverge (No. 107). For a group with the option on the move stays: a device uploads a
    tab under the container the group gives it, and the sync looks for pairs by it too (No. 108). The core of the rule is one for the
    add-on and for the sync. Decisions 20–22 in `design.md`, requirements of the specs `containers` and `cloud-sync`, task groups
    25–27. The hotkey "a new tab in the container of the group" is a separate change.
- [x] ✅ Decide which container a new tab without a container gets in a group with these settings: the container `Work`, the option
  "change the container" is on, "no container" stands among the exclusions.
  - Now, and so it is written in decision 20 of `design.md` and in the spec: `getCookieStoreIdForNew` sees "no container" among the
    exclusions and leaves a new tab without a container. This is both the button "new tab" of the add-on and a Ctrl+T tab. In such a
    group not a single new tab gets the container `Work`.
  - The developer put the exclusions off in the analysis of No. 107, so this line stayed as in the code.
  - The conflict page is linked with it: the tab "open without a container" with the box of the exclusion the page creates itself, to
    the add-on it is a new tab of the browser, and it is exactly this line that keeps it without a container.

  Choose the outcome:
  - [x] Leave it as it is: the exclusion "no container" works for new tabs too.
    - Decision: left as it is (the developer). "No container" is put among the exclusions by the conflict page too, when the user
      chooses "open without a container and exclude": the other extension creates a tab without a container, to the add-on it is new,
      and the group does not touch it any more. If a new tab got `Work`, the dispute with the extension would begin anew, and the box
      on the page would decide nothing. The code and the spec are such already; the reason is written in decision 20 of `design.md`.
  - [ ] A new tab without a container gets `Work` in such a group too: the exclusions are only about open tabs. Then the tab of the
    conflict page has to be created so that the add-on does not count it as new.
- [x] ✅ Decide whether the sync creates a tab from the cloud by the settings of the group, as all the rest do (the exception of No.
  104).
  - Example: a group with the container `Work`, the option "change the container" is on. On the first device the group has a tab
    without a container, opened before the option was turned on. On the second device the sync created it without a container, and it
    went into `Work` only at the first navigation.
  - The exception was brought in because a device that created a tab not where the cloud had named it uploaded this divergence, and
    the copies grew (decision 12 of `design.md`).

  Choose the way:
  - [ ] The sync passes the settings of the group, the exception goes away.
  - [ ] Leave it as it is: the tab is created without a container and is moved at the first request.
  - [x] In the cloud a tab stands under the container its group gives it; the sync still creates it where the cloud names it (the
    developer).
    - Decision: which container a tab has is decided by the device that uploads it, not by the one that creates it. In the example the
      first device uploads the tab as `Work`, and the second one creates it in `Work` at once. The exception of No. 104 stays, but
      there is no divergence any more: the cloud names the final container. The special comparison of records, written in decision 22
      at first, is removed. Decision 22 in `design.md`, the requirement "The cloud names a tab by the container its group gives it" of
      the spec `cloud-sync`, task group 27.
- [x] ✅ Decide how the add-on tells a new tab of the browser: the mark of decision 20 of `design.md` is unreliable (a review of the
  plan by an agent, rechecked by the code).
  - Decision 20 assumes that every new tab goes through [processCreated](/addon/src/js/tabs.js#L187), where it gets the mark, and its
    first request reaches [onBeforeTabRequest](/addon/src/background.js#L105), where the mark is taken off. A tab can miss both.
  - The mark is not taken off, and a long-standing tab stays "new":
    1. The handler of requests is off: it is needed only when some group has a container, a catch rule or the option on
       ([isNeedBlockBeforeRequest](/addon/src/js/groups.js#L1355)). A Ctrl+T tab was opened, a site was visited; later the group was
       given the container `Work` — F5 recreates the tab in `Work`. This is No. 107 again.
    2. A tab without a group: the handler exits before the decision. Later it is moved into the group `Work`, and it is recreated.
  - The mark is not set, and a new tab does not get the container of the group, though it does now:
    3. A new window with the setting "create a group for a new window", the default group has the container `Work`. The tabs of a new
       window `processCreated` skips ([onCreated](/addon/src/js/windows.js#L396) of the window sets the skip), and the tab of the
       window is left without a container.
    4. A restart of the add-on or of the browser: the mark lives in memory. An empty tab of a group is no longer new after a restart.
  - The spec and decision 20 diverge from each other too: the spec says "new until the first load", decision 20 takes the mark off also
    at a move into another group.

  Choose the way:
  - [x] (recommended) A tab is new until a page has loaded in it. The mark is set by `processCreated` before the check of the skip of
    the window, and is taken off by the load of a page, of which the add-on always learns, not by the handler of requests. The cases
    1–3 are closed. The case 4 stays: an empty tab that outlived a restart will be left without a container. A new tab another group
    caught at the first request the request passes to the move with the answer "new" already.
    - Decision: so it is written (the developer). Decision 20 and the risks in `design.md`, the scenario "The tab of a new window that
      gets a group" of the spec `containers`, tasks 26.1 and 26.2. The place of the mark was later moved from `processCreated` into
      the event `tabs.onCreated` itself (the finding "Set the mark "new"…" below); the rest is in force.
  - [ ] Without a mark: new is a tab with an empty address and without an opener. It closes all four cases, but the active tab of a
    window the browser brought back also tells an empty address during its load
    ([BEHAVIOR-CREATE-TABS.md](/docs/BEHAVIOR-CREATE-TABS.md) §28) and will be taken for a new one.
- [x] ✅ Look for pairs in a sync in one pass, by the container the group gives a tab (a review of the plan by an agent, confirmed by a
  run).
  - Decision 22 at first looked for a pair in two passes: the address and the container, then the address and the container the group
    gives. When an address stands in the group twice, the first pass brings together the wrong tabs.
  - Example, one device, the group `Work`, the option is on. The tabs: `x` without a container, opened from the page `parent`; one more
    `x` in `Work`, without an opener. Both go into the gist as `Work`. At the next sync the first pass gives the tab of `Work` the
    first record of the gist, and this is the record of the tab without a container.
  - The outcome: the tab of `Work` gets someone else's opener, and the gist is uploaded once more, without a single change. Then rest.
  - The run, `sandbox/container-bugs/rule-proto/two-devices.test.js`, the scene `opener-twins`: with two passes the uploads are
    `yes, yes, no, no`, the tab has got an opener; with one pass (`PASSES=1`) `yes, no, no, no`, there is no opener. The other scenes
    and the tests of the repository give the same with one pass as with two.

  Choose the way:
  - [x] (recommended) One pass, by the address and the container the group gives. The cloud already names a tab by this container, so a
    separate exact pass adds nothing, and the order of tabs with one address is kept.
    - Decision: one pass (the developer). Decision 22 in `design.md`, the requirement "The cloud names a tab by the container its group
      gives it" of the spec `cloud-sync` with the scenario "Two tabs of one address keep their openers", task group 27.
  - [ ] Leave two passes and guard the opener and the sub-group from a swap separately.
- [x] ✅ An unarchiving through the cloud: create the tab in the container the cloud names (a review of the plan by an agent, rechecked by
  the code).
  - The group `Work`, the option is on. On the second device it is archived, the tab is saved without a container; in the gist the group
    is out of the archive already, the tab stands under `Work`.
  - The sync finds the pair of the tab and leaves the local record, with the container of its archive
    ([syncTabs](/addon/src/js/sync/cloud/cloud.js#L712)), and then creates all the tabs of the group anew. The tab is created without a
    container and goes into `Work` only at the first navigation.
  - There are no copies and no extra uploads, but the requirement "A tab from the cloud opens in the container the cloud names" of the
    spec `cloud-sync` does not hold here.

  Choose the way:
  - [x] (recommended) When the sync takes a group out of the archive, a tab with a pair takes the container of the record of the cloud.
    - Decision: so it is written (the developer). Decision 22 in `design.md`, the scenario "A group the cloud takes out of the archive"
      of the spec `cloud-sync`, tasks 27.1 and 27.2.
  - [ ] Leave it: the tab is moved at the first navigation.
- [x] ✅ Decide under which container a tab the group will never move goes into the cloud (a review of the plan by an agent).
  - The group `Work`, the option is on, a page of another extension is open in it without a container. The add-on does not see the
    requests of such pages, so on this device the tab will stay without a container.
  - By decision 22 it goes into the gist as `Work`, and the second device creates it in `Work`. A page of an extension in a container may
    work differently than without one. There is no circle.
  - The restore of a backup creates such a tab in `Work` now too.

  Choose the way:
  - [ ] Leave it: the sync and the restore behave the same.
  - [x] A tab with an address that is not of the web the group does not move and does not upload into the cloud under its container.
    - Decision: wider than the pages of extensions (the developer). A group decides only for a tab with an address `http` or `https`. A
      tab of any other address stays in its container: an open one, at the creation of a saved one and in the cloud. A page of the
      browser (`about:`, but for the empty pages) goes without a container at the creation and in the cloud. The exceptions are written
      in one place, in the core of the rule of an open tab, by two checks of the address in [utils.js](/addon/src/js/utils.js). Decision
      20 and the risks in `design.md`, the requirement "A group decides the container of a tab of the web alone" of the spec
      `containers`, a scenario of the spec `cloud-sync`, the tasks of groups 26 and 27.
- [x] ✅ Write down how a request tells a tab of source code (`view-source:`): decision 20 of `design.md` said "now does not touch it", but
  the handler of requests does not see it (a reading of the plan before group 26).
  - The request of such a tab comes with the address without `view-source:`
    ([BEHAVIOR-CREATE-TABS.md](/docs/BEHAVIOR-CREATE-TABS.md) §21), and [getRequestedTab](/addon/src/background.js#L89) puts it into
    `tab.url`. The rule by the address sees an address of the web, and the tab is recreated in the container of the group as an ordinary
    page, as now too.
  - The tab itself at the moment of the request shows the former address or an empty one (the developer). At F5 and at a navigation by a
    link inside the source code the former address is `view-source:…` itself.
  - The first load of a new tab of source code (Ctrl+U) and `view-source:` typed in an ordinary tab cannot be told: at this moment the tab
    shows an empty address or the address of an ordinary page. This is the bug of the browser 1683646, it is written at
    [onBeforeTabRequest](/addon/src/background.js#L105).
  - The manual scenario "A tab that shows the source of a page loads anew" of the spec `containers` expects the same tab after F5.

  Choose the way:
  - [ ] (recommended) The handler does not touch a tab that shows `view-source:` at the moment of the request. Say plainly in decision 20:
    the first load of such a tab stays as now. Price: an ordinary address typed in a tab of source code the group will take at the next
    navigation. The developer: "if there is a way to skip the handling of `view-source:` without problems, we take it".
  - [ ] Leave it as now: remove "now does not touch it" from decision 20, remove the manual scenario from the spec.
  - [x] A tab of source code is a tab of its page, everywhere, without a special case (the developer).
    - Decision: so it is written. The check "an address of the web", `isWebUrl`, answers "yes" for `view-source:http…` too: for such a tab
      a group decides as for its page — at a request, at a move into a group, at the creation from a saved one and in the cloud. Nothing
      is added to the handler of requests, a test in `test-addon` is not needed. At F5, in a group that reopens the tab, the source code
      becomes an ordinary page, as before: the request comes without `view-source:`. Decision 20, the alternatives and the risks in
      `design.md`; the description of the requirement "A group decides the container of a tab of the web alone", a row of the table and
      the scenario of the move of the spec `containers`, a scenario of the spec `cloud-sync`; the manual scenario about F5 is removed from
      the spec and from the checks of group 26; task 26.2.
- [x] ✅ Decide what takes the mark "new" off: any address that is not empty, as it was in decision 20 of `design.md`, or only an address of
  the web.
  - Measured (R21.09, [BEHAVIOR-CREATE-TABS.md](/docs/BEHAVIOR-CREATE-TABS.md) §77): when an extension replaces the new tab page, a Ctrl+T
    tab is born on `about:blank` and in 16 ms shows the address of the page of the extension, `moz-extension://…`. There is no request.
  - Decision 20 at first took the mark off by any address that is not empty, that is, for such a tab at once, before the first navigation.
    For the users with such an extension a Ctrl+T tab with the option "change the container if it is another one" off would not get the
    container of the group. In 5.3.1 it gets it at the first navigation.
  - In the risks of `design.md` this was written as a rare case, "the first page of a new tab is not of the web".

  Choose the way:
  - [x] (recommended) A tab is new until a page of the web has loaded in it: the mark is taken off by an event of the tab with an address
    `http` or `https` and by the closing of the tab.
    - The mark is read only by a request into the web. The move into a group does not read it: a tab with an address that is not of the web,
      an empty new one too, it does not touch, and the container of the group the tab gets at the first request.
    - A Ctrl+T tab that first opened the settings of the browser or a page of an extension, and then a site, goes into the container of the
      group, as in 5.3.1.
    - Decision: so it is written (the developer): the rule does not hold a list of "empty" addresses and does not depend on what the
      browser or an extension shows in a new tab. Decision 20 and the risks in `design.md`; the requirement "A new tab without a container
      gets the container of the group" of the spec `containers` with two new scenarios, "A new tab shows a page of an add-on first" and "A
      new tab is moved into a group"; tasks 26.1 and 26.2.
  - [ ] Leave it as written: for the users with a replaced new tab page only a tab the add-on itself creates gets the container of the
    group.
- [x] ✅ Set the mark "new" and begin the read of the group from the session in the handler of `tabs.onCreated` itself, before the wait of 50
  ms (a reading of the plan before group 26).
  - Decision 20 of `design.md` and task 26.2 said: the mark is set by [processCreated](/addon/src/js/tabs.js#L187). It begins with a wait of
    50 ms.
  - While no group needs the requests, the handler of requests is off, and nothing holds the load. The event with the address comes about 20
    ms after `tabs.onCreated`, and the whole load can fit into 50 ms ([BEHAVIOR-CREATE-TABS.md](/docs/BEHAVIOR-CREATE-TABS.md) §23: R21.01 —
    the address in 19 ms, R21.03 — the end of the load in 42 ms).
  - Then the event with the address comes before the mark, it has nothing to take off, and the mark is left on a tab with a loaded page.
    Later the group is given a container, F5 — and the tab is recreated in it: this is No. 107.
  - So is born a tab without an opener that loads an address at once. The measured way is `tabs.create` with an address, called by another
    extension (R21.01). A bookmark opened in a new tab is not measured.
  - The read of the session begun in the event itself also closes the risk "an empty group is opened in a new window" of `design.md`: it
    stands in the queue of the cache before [apply](/addon/src/js/groups.js#L63) writes the group to the tab. `windows.create` answers after
    all the events of the new window (`BEHAVIOR-CREATE-TABS.md` §66, measured for a window with addresses), the value of the session is
    readable already in `tabs.onCreated` (§29), and the cache runs the operations of one key in turn.
  - A recheck by the code and by all the `BEHAVIOR-*.md` found two more entries of the same trouble, "the mark lands on a tab that has shown
    an address of the web already":
    - an event of the creation put off until the end of the start of the add-on: `tabs.onCreated` pile up until
      [addEvents](/addon/src/background.js#L393) and come with the snapshot of the moment of the birth, and of `tabs.onUpdated` the last one
      is left;
    - a tab born with its address: one created unloaded and a background tab of a window that came back (`BEHAVIOR-CREATE-TABS.md` §27, §46).
  - Decision (the developer, the analysis in the chat by a map "how a tab appears"): there are five places, there are no others.
    1. Set by [onCreated](/addon/src/js/tabs.js#L167), synchronously, before the wait, by five conditions of the event: the add-on has finished
       its start, there is no opener, there is no container, the address is not of the web, the tab is not pinned. The read of the group from
       the session begins there too.
    2. Taken off by [processCreated](/addon/src/js/tabs.js#L187) after the wait: the add-on's own tab (`skip.created`) or the session has a
       group.
    3. Taken off by the first line of [onUpdated](/addon/src/js/tabs.js#L271): the tab shows an address of the web.
    4. Taken off by [onRemoved](/addon/src/js/tabs.js#L416).
    5. Read by [onBeforeTabRequest](/addon/src/background.js#L105), right after `Tabs.waitOnCreated`; it does not take it off.

    Rejected in the analysis: to take it off by `{status: complete}`; to take it off in the request as a spare way. Written: decision 20 (the
    block "Where the mark is set, taken off and read" with the reason of each place), the alternatives and the risks in `design.md`; the text
    of No. 107 above; the description of the requirement "A new tab without a container gets the container of the group" and three new
    scenarios of the spec `containers`; tasks 26.1–26.3. The block of tests of this requirement is written in
    [containers.test.js](/addon/test/containers.test.js): 13 tests, before the code of group 26 seven are red.
- [x] ✅ Mark as "new" only a tab without an opener and without a container (a proposal, a reading of the plan before group 26).
  - The two questions about the container answer differently in one row of the table of decision 20 of `design.md`: "without a container, the
    option is off". To a tab in a container the mark changes nothing.
  - What it gives: the group from the session the add-on reads only for such a tab, not for every one the browser created. A tab by a link
    from a page, the most frequent one, goes without the read.

  Choose the way:
  - [ ] (recommended) Without an opener and without a container.
  - [x] And also with an empty address in `tabs.onCreated`: a tab that was born with an address is not new.
    - Decision: so, with one correction (the developer): the condition is "the address at the birth is not of the web", not "empty". The rule
      still holds no list of empty addresses. The fact about a bookmark and about a link from another program is no longer needed: a tab born
      with an address of the web is an open one, one born without it and without an opener is new until it loads a page, and in both cases its
      long-standing page is not lost. The conditions are written in the table of decision 20 of `design.md` together with the finding "Set the
      mark "new"…" above.
    - The background tabs of a window the browser brought back come into `tabs.onCreated` with their addresses already and without an opener
      ([BEHAVIOR-CREATE-TABS.md](/docs/BEHAVIOR-CREATE-TABS.md) §27, [BEHAVIOR-OPENER.md](/docs/BEHAVIOR-OPENER.md) §15). With the setting
      "create a group for a new window" such a window without a group gets a new group ([onCreated](/addon/src/js/windows.js#L396),
      [add](/addon/src/js/groups.js#L464)), and by decision 20 all its tabs without a container are "new": the move recreates them in the
      container of the default group, as now too. With this condition they stay as they are.
    - A fact is needed: with what address a bookmark opened in a new tab and a link from another program are born. Measured are `tabs.create`,
      `window.open`, a click of the wheel and Ctrl+T: the address is empty (§23, §76). If such a tab is born with an address, it will stop
      being new.
- [x] ✅ The key of `params` by which a request hands the move a caught new tab is a set of the ids of new tabs, not a flag (a reading of the
  plan before group 26).
  - Decision 20 of `design.md` and task 26.2 say "a new key of `params` of `move`", without the form.
  - The request puts a caught tab into [moveTabsBatch](/addon/src/background.js#L72): the batch gathers the tabs of one group for 100 ms and
    calls `Tabs.move` once for all. One batch can have a new tab and an open one.
  - The edits: the batch keeps for each tab whether it is new, as [reopenTabsBatch](/addon/src/background.js#L78) keeps its values; the key is
    entered into the dictionary of [DESIGN-PARAMS.md](/docs/DESIGN-PARAMS.md) §2 as a set of ids. Decision 20 and task 26.2.
  - Decision: so it is written (the developer). The key is called `freshTabIds`: a set of the ids of tabs the move counts as new. The key cannot
    be done without: the request is let go, the move goes in 100 ms, and by this time the tab has no mark "new", while the scenario "A new tab
    is caught by another group" of the spec `containers` expects it in the container of the group. The key `auto` does not suit: a long-standing
    tab caught by a rule has it too. Decision 20 in `design.md`, tasks 26.2 and 26.3.
- [x] ✅ Give the cleaning of removed containers the address of a saved tab (a reading of the plan before group 26).
  - Decision 21 of `design.md`: [replaceGoneContainers](/addon/src/js/groups.js#L1203) calls `getCookieStoreIdForExisting`, and that one by
    decision 20 looks at the address of the tab first of all.
  - [replaceContainerIds](/addon/src/js/groups.js#L1165) hands its callback only the id of the container and the sign "this is a tab". The
    cleaning has no address.
  - Without the address a saved tab of a page of an extension from a removed container, in a group with the option on, will be saved under the
    container of the group, and the same tab opened at once will get into a temporary one. "Saved and opened later" will diverge from "opened at
    once" ([DESIGN-GROUPS.md](/docs/DESIGN-GROUPS.md) §9).
  - The edits: `replaceContainerIds` hands the callback the tab itself too; task 26.2 and [DESIGN-GROUPS.md](/docs/DESIGN-GROUPS.md) §8.
  - Decision: so it is written (the developer). `replaceContainerIds` names to the callback the tab itself instead of the sign "this is a tab".
    The reason is wider than the example above: without the address the rule would take every tab of a removed container for a tab that is not of
    the web, and an ordinary `https` in a group with the option on would go into a temporary container instead of the container of the group. To
    leave the cleaning `getCookieStoreIdForNew` is rejected: the key `temporaryIfGone` of two functions and a different container by the way.
    Decision 21 in `design.md`, tasks 26.2 and 26.3.
- [x] ✅ Fix in this change the circle of uploads because of the tab `about:home`: the edit of the move of decision 20 of `design.md` opens it to
  groups with a container too (a check of the sync on two devices, on the stub).
  - The bug is in the present code without this change too. In a group without a container the tab of a new window is active, its address is
    `about:home` ([BEHAVIOR-CREATE-TABS.md](/docs/BEHAVIOR-CREATE-TABS.md) §26). The other device creates it as `about:newtab`: `tabs.create` does
    not take `about:home`, and a call without an address opens the new tab page (§16). It uploads `about:newtab`. The first device does not find a
    pair for its `about:home`, leaves it, as it is active, and creates `about:newtab`. Over 4 rounds 7 uploads of the gist and an extra tab
    `about:newtab` per round on both devices.
  - A group with a container has no circle now: the move of the tab of a new window into the group recreates it in the container of the group, and
    it becomes `about:newtab` (one upload, then rest).
  - By decision 20 the move does not touch an empty new tab. It stays `about:home`, and the circle is the same as in a group without a container:
    7 uploads over 4 rounds.
  - The rest is in order. Ctrl+T, a page of an extension, a sync, then a site, with the option off and on: an upload only for a real change, then
    rest. If the same site is opened in the copy of this tab on the other device too, with the option off both are left with two tabs of the site,
    in the container of the group and without it, once; from there on rest.
  - The probe: `sandbox/container-bugs/new-tab-proto/new-tab.test.js`, a prototype of the mark "new" on top of
    `sandbox/container-bugs/rule-proto/`. The scenes `ext`, `ext-both`, `moved`, `home`; `ROOT=../../../` — the code of the repository,
    `CONTAINER=none` — a group without a container, `CLEAR=any` — the mark is taken off by any address that is not empty.
  - The cause: the add-on assumed that a tab created by a saved address shows this address, and `about:home` it creates as `about:newtab`. Fixed
    here (the developer): the record No. 109 in the section Bugs, a red test, task group 28.
  - Rejected by the developer:
    - one address `about:blank` for an empty tab: a saved empty tab would come back as an empty page without a search, not as the new tab page;
    - the sync does not touch empty tabs: the offsets of the openers of tabs (`openerOffset`) break;
    - `about:blank` in one class with `about:home` and `about:newtab`: a real tab `about:blank` would not come back from the cloud as itself.

  How to fix (the developer):
  - [x] The new tab page is named in the cloud by one address, `about:newtab`; the device that gets it decides itself how to create it and what to
    compare it with.
    - Decision: so it is written. Decision 23 and the risks in `design.md`, the requirement "The new tab page has one address in the cloud" of the
      spec `cloud-sync`, task group 28. The probing function stands in [cloud.js](/addon/src/js/sync/cloud/cloud.js), next to the sync, the only one
      to call it.
    1. Into the cloud:
       - `about:home` and `about:newtab` go as `about:newtab`;
       - `about:blank` goes as it is.
    2. From the cloud:
       - `about:newtab`: the pair is a tab of the device `about:home` or `about:newtab`. There is no pair — a tab with the address `about:newtab` is
         created: `prepareUrlForCreate` in [tabs.js](/addon/src/js/tabs.js) makes of it a call without an address, and the browser opens its new tab
         page;
       - `about:blank`: the pair is only an `about:blank`. There is no pair — `about:blank` is created.
    3. A device where a tab without an address shows another address (a page of an extension that has replaced the new tab page) has to know this
       address. A tab with such an address on this device is the new tab page too: it goes into the cloud as `about:newtab` and serves as a pair for
       `about:newtab`.
       - There is the permission `browserSettings`: the address is given by `browserSettings.newTabPageOverride`. It names the very address the tab
         shows (R21.09, [BEHAVIOR-CREATE-TABS.md](/docs/BEHAVIOR-CREATE-TABS.md) §77).
       - There is no permission: a workaround, one function in the background without links to the rest of the code. This is a crutch, not a part of
         the add-on, the code is not made more complex for its sake:
         1. it is called at the start of a sync; the address lies in a variable of the module and in `storage.session`, which the browser itself
            clears at a restart, so the probing goes once per session of the browser;
         2. it creates a pinned inactive tab without an address through `Tabs.create`;
         3. it waits until the tab names an address, for no longer than 100 ms, and reads it;
         4. it remembers the address and closes the tab.
    - Checked: the rules 1 and 2 by a prototype on a copy of the code of the repository, `sandbox/container-bugs/empty-url-proto/`: the scene `home`
      with `ROOT=../empty-url-proto/` — one upload and rest, with a container of the group and without; the red test is green there, the other tests of
      the copy are green. The rule 3 — by the code and by R21.09: the stub does not model a replacement of the new tab page.
    - Accepted as a care of the user, the code is not made more complex (the developer):
      - the machine has not shown the page in 100 ms: the address for this session of the browser is wrong, a circle is possible;
      - the replacement was installed, removed or changed in the middle of a session: the address is out of date until a restart of the browser;
      - the closed probing tab stays in the "recently closed tabs" of the browser.
    - The setting of the browser "New tabs: Blank Page" does not hinder the rule: such a tab names the address `about:newtab`, not `about:blank` (R21.09
      with this setting, `BEHAVIOR-CREATE-TABS.md` §78). Ctrl+T is measured; a call of `tabs.create` without an address with this setting is not
      measured.
- [x] ✅ Decide what to do with the scenario "The tab of a new window that gets a group" of the spec `containers`: in a window with one tab it will not
  hold while No. 110 of `BUGS.md` stands (the writing of the test of the scenario, on the stub).
  - The scenario: the setting "create a group for a new window", the default group has the container `Work`; the user opens a window, the tab of the
    window loads a site — and it is in `Work`.
  - A new window opens with one tab. [onCreated](/addon/src/js/windows.js#L396) calls [add](/addon/src/js/groups.js#L464), that one `Tabs.move`. The only
    tab of a window the browser does not move and does not name in the answer of `tabs.move`, and `Tabs.move` does not write the group to it (No. 110).
  - The tab is left without a group, the handler of requests exits on it before the decision, and it loads the site without a container: the mark "new"
    decides nothing here. In the test: the group of the window has not a single tab.
  - The test of the scenario therefore opens a window with two empty tabs, `windows.create({url: ['about:blank', 'about:blank']})`: with two tabs the
    group is written, and it checks that the tab of a new window gets the mark before the skip of the window. Task 28.2 went round No. 110 the same way.

  Choose the way:
  - [x] (recommended) Fix No. 110 in this change, by a separate task group before group 26: without it the scenario does not hold for the user, not only
    in the test. After the edit the test opens an ordinary window.
    - Decision: so it is done (the developer). The cause is wider than a new window: the answer of `tabs.move` does not name a tab that is alone in its
      window, and everyone who reads the answer of a move lost it. The rule stands in one place, in [moveNative](/addon/src/js/tabs.js#L1593): such a tab
      is brought back into the answer. The record No. 110 in the section Bugs, decision 24 and the risks in `design.md`, task group 29. There is no
      requirement in the specs: the groups have no spec of their own, the scenario of the spec `containers` stays as written, and its test opens an ordinary
      window, `windows.create()` without addresses.
  - [ ] Leave No. 110 in `BUGS.md`, the test with two tabs, and write into the risks of `design.md`: the tab of a new window gets the container of the group
    only after the edit of No. 110.
- [x] ✅ Decide where the tests take the answer of `browserSettings.newTabPageOverride` from: after the code of task 28.3 two tests are red, and both because
  of the stub, not because of the add-on (the application of group 28, checked by a run).
  - `getNewTabPageUrl` is called at the beginning of every sync (decision 23 of `design.md`). With the permission `browserSettings` it reads
    `browserSettings.newTabPageOverride`. Of the settings of the browser the stub models only `newTabPosition` and `verticalTabs`
    ([browser-stub/README.md](/browser-stub/README.md), the coverage table). The test "Browser settings from the cloud" in
    [settings.test.js](/addon/test/settings.test.js) runs a sync with this permission and fails:
    `"browserSettings.newTabPageOverride.get" is not modeled`.
  - Without the permission the probing goes: `Tabs.create` creates a pinned tab. The test "A browser with another name of the default container" in
    [cloud-sync.test.js](/addon/test/cloud-sync.test.js) goes under IceCat, where `Tabs.create` names to the tab the container `icecat-default`, and the stub
    does not create such a tab: `"tabs.create" is not modeled: a cookieStoreId that is not the default one or the one of a container`. Before the probing this
    test did without tabs.
  - The other tests are green, the tests of tasks 28.1 and 28.2 among them. Task 28.3 is not ticked: its check is a green `npm run test`.
  - The probe: `sandbox/container-bugs/apply-28/new-tab-page-override.test.js`.

  Choose the way:
  - [x] (recommended) Model `browserSettings.newTabPageOverride.get` in the stub: the address of the new tab page of the profile, `about:newtab`
    ([BEHAVIOR-CREATE-TABS.md](/docs/BEHAVIOR-CREATE-TABS.md) §77, §78); `set` and `clear` stay "not modeled". The IceCat test is run with the permission
    `browserSettings`, and the probing does not go in it.
    - The developer's correction: code and tests are not written to the stub, the stub models the browser exactly. So all the settings of `browserSettings` the
      stub does not have are modeled whole, not one `get`; and a pinned tab created without an index while the active tab is pinned: the probing creates it
      without an index, and the stub answered "not modeled" to this. The IceCat test does not get the permission: the stub names the stores by the browser of
      the profile, `icecat-default` for IceCat.
    - Decision: so it is done (the developer). The stub models all the settings of `browserSettings`, the place of a tab without an index and the names of the
      stores by the browser of the profile; the probing creates a tab without an index. Decision 25 and the risks in `design.md`, three new requirements and one
      changed in the spec `test-browser`, task group 30. Both tests are green without a single edit in them, task 28.3 is ticked.
    - The edits: a model in [browser-stub.js](/browser-stub/browser-stub.js), a row of the coverage table in
      [browser-stub/README.md](/browser-stub/README.md), a test in [browser-stub.test.js](/browser-stub/browser-stub.test.js), a scenario in the spec
      `test-browser`, a line each in two tests, a new task group.
    - What `get` of this setting answers in `levelOfControl` the round R21.09 did not write down: the sources of Firefox (`ext-browserSettings.js`) are needed.
  - [ ] Do not touch the stub: both tests give it the model themselves, `profile.handle('browserSettings.newTabPageOverride.get', …)`, as a prop of the test, and
    the IceCat test gets the permission `browserSettings`. The specs do not change. Price: the prop repeats what is measured already, and it will have to be given
    to every new test of a sync with this permission.
- [x] ✅ Decide whether to create the tab probing the new tab page with an index: without an index the browser can put it into a sub-group (by the sources of Firefox
  160, not measured in the browser; found by an agent while modeling the stub, rechecked by the sources).
  - The probing: `getNewTabPageUrl` in [cloud.js](/addon/src/js/sync/cloud/cloud.js) calls `Tabs.create({pinned: true, active: false})`, without an index (decision
    23 of `design.md`).
  - The sources: `#insertTabAtIndex` in `browser/components/tabbrowser/Tabbrowser.sys.mjs`, the tag `FIREFOX_160_0_RELEASE`, lines 5521–5557 and 5610–5622 (a copy
    in `sandbox/firefox-src/`). For a tab without an index with the setting `newTabPosition: afterCurrent` the group of the active tab is taken,
    `tabGroup = previousTab.group`, and the tab is added into it, `tabGroup.appendChild(tab)`. A pinned tab goes the same way. With an explicit index this block is
    not executed.
  - The probing goes exactly without the permission `browserSettings`, when the add-on does not control this setting. The active tab in a sub-group is an ordinary
    state of a group of STG.
  - What a pinned tab does in a sub-group is not known: the stub answers "not modeled" to this.
  - [createTempActiveTab](/addon/src/js/tabs.js#L1233) creates its tab with `index: 0` for the same reason: there the tab does not get into a sub-group
    ([BEHAVIOR-TABGROUPS.md](/docs/BEHAVIOR-TABGROUPS.md) §7).

  Choose the way:
  - [x] (recommended) The probing creates the tab with `index: 0`, as `createTempActiveTab`: one edit in `cloud.js`, a line in decision 23 of `design.md` and in
    [DESIGN-CLOUD-UPLOAD.md](/docs/DESIGN-CLOUD-UPLOAD.md) §7.
    - Decision: so it is done (the developer). The browser needs the index, not the stub. Decision 23 and the risks in `design.md`, task 30.6. The pinned tabs of a
      backup are still created without an index: this is No. 111 in `BUGS.md`, it is not fixed here.
  - [ ] Measure in the browser first: a test in `test-addon` — `afterCurrent`, the active tab in a sub-group, `tabs.create({pinned: true})` without an index.
  - [ ] Leave it without an index.
- [x] ✅ Name in `design.md` and `tasks.md` the function through which a request and a move ask the two questions about the container (a check of the change before the
  archive).
  - Decision 20 of `design.md` and task 26.2 said: [onBeforeTabRequest](/addon/src/background.js#L107) and
    [recreateTabsForContainer](/addon/src/js/tabs.js#L1556) ask `isContainerAllowed`, and at a "no" `getCookieStoreIdForNew`.
  - In the code both call one exported [getCookieStoreIdForReopen](/addon/src/js/tabs.js#L2244): it asks its own question about each tab.
  - Only it called `isContainerAllowed`. The function is removed, its check of the address is moved into `getCookieStoreIdForReopen`: an open tab with an address of the
    web is answered by `getCookieStoreIdForExisting`, a tab of another address stays in its container.
  - The behavior is the same as in decision 20. [DESIGN-GROUPS.md](/docs/DESIGN-GROUPS.md) §9 names `Tabs.getCookieStoreIdForReopen`.
  - Decision: so it is written (the developer). Decisions 20 and 22 in `design.md` and task 26.2 name `getCookieStoreIdForReopen` and do not name `isContainerAllowed`.
    The specs do not change.
- [x] ✅ Part the names: the word `new` in [tabs.js](/addon/src/js/tabs.js) named three different things (the analysis of the code of group 26 with the developer).
  - A new tab of a group, the one `newTabContainer` is for: `getCookieStoreIdForNew`, `assignGroupKeysForNew`. The word `new` stays with it.
  - A tab of the browser with the mark "new": `markNew`, `isNew`, `tabIdsConsideredNew`. Now it is `fresh`: `markFreshAndLoadGroup`, `isFresh`, `isFreshTab`, the key of
    the move `freshTabIds`, the set of the module `markedFreshIds`.
  - A record of a list that `createMultiple` has to create, the key `tab.new`. This is a saved tab, by the rule of group 26 exactly not a new one. Now it is
    `tab.missing`, to match the parameter `createMissing`.
  - The local variables "a tab just created" are renamed by the action: `createdTab`, `missingTabs`, `recreatedTabs`.
  - Decision: so it is done (the developer). The behavior does not change. Decision 20 in `design.md`, task 26.2, [DESIGN-GROUPS.md](/docs/DESIGN-GROUPS.md) §9 with the
    term "a fresh tab", the key in [DESIGN-PARAMS.md](/docs/DESIGN-PARAMS.md) §2. The specs do not change: they speak of the behavior.
- [x] ✅ One format of the names of the functions that give the id of the container of a tab (the analysis of the code of group 26 with the developer).
  - It was: `getNewTabContainer`, `getAllowedContainer`, `getRequiredContainer`, `getContainer` in [tabs.js](/addon/src/js/tabs.js) and `getContainerOfGroup` in
    [cloud.js](/addon/src/js/sync/cloud/cloud.js). Somewhere with `Tab`, somewhere without, and everywhere `Container`, though they give a string.
  - The developer's rule: `cookieStoreId` is a string, `container` is an object with `name` and `icon`. The name of a function begins with `getCookieStoreIdFor` and names
    what the answer is for.
  - Decision: so it is done (the developer). The behavior does not change.
    - `getCookieStoreIdForNew` — for a tab whose container is still being chosen;
    - `getCookieStoreIdForExisting` — for a tab that has a container already: leave it its own or give the container of the group;
    - `getCookieStoreIdForReopen` — in which container to reopen a tab of the browser at a request and at a move;
    - `getCookieStoreIdForCompare` — by which id to compare a saved tab with an open one;
    - `getCookieStoreIdForCloud` — by which id a tab goes into the cloud and looks for its pair there.

    The steps inside are named by what they decide by, with the tail `By…`: `getCookieStoreIdByUrl` (the former `applyContainerRule`) looks at the address,
    `getCookieStoreIdByGroup` (the former `decideContainer`) at the settings of the group. The object they get is `containerContext`: the address and the container of the
    tab, the container, the option and the exclusions of its group. In the ids of the browser it is put together by `getContainerContext` (the former `getBrowserRule`), the
    sync puts it together itself.

    The second argument of all is `group`, the former `containerParams`. Four functions of `groups.js` that put into a tab the keys of the group for `Tabs.create`
    (`getTabParams`, `getNewTabParams`, `setTabsParams`, `setNewTabsParams`) have become two in `tabs.js` with the same tails: `assignGroupKeysForNew` and
    `assignGroupKeysForExisting`. Each takes a tab or a list and gives the same back. The first one also puts the key `asNew` into the tab: by it `Tabs.create` itself asks
    `getCookieStoreIdForNew`, so the container of a created tab is decided in one place.

    The variables with a string inside are also named `…CookieStoreId`. The names in `design.md`, `tasks.md`, [DESIGN-GROUPS.md](/docs/DESIGN-GROUPS.md) and
    [DESIGN-PARAMS.md](/docs/DESIGN-PARAMS.md); the records of the section Bugs are left with the former name, as they were.
