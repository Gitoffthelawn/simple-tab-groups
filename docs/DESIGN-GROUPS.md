# Groups, tabs and windows — how a group owns its tabs

What a group promises about its tabs and which windows the add-on works in. The code is
`addon/src/js/groups.js`, `tabs.js` and `windows.js`; the browser facts are in
`BEHAVIOR-CREATE-TABS.md`, `BEHAVIOR-MOVE-TABS.md`, `BEHAVIOR-REMOVE-TABS.md` and
`BEHAVIOR-TABGROUPS.md`.

## 1. Pinned tabs are outside the logic

The add-on never touches a pinned tab. The one exception is a tab that cannot be hidden — a
microphone, a camera or a screen share, `Tabs.isSharing`: wherever the add-on would have to hide
it, it pins the tab itself and unbinds it from its group completely (`Groups.pinSharingTabs`, the
first step of `Groups.hideTabs`), and tells the user about it a couple of times
(`thisTabsWerePinned`). A move into an unloaded group (`Tabs.move`) pins such tabs in advance,
before the focus leaves and before the move. Into a loaded group such a tab moves like any
other; its copy on a recreate in another container (`recreate`) is loaded right away
(`allowDiscarded: false`). A pinned tab holds no group and no sub-group: `Tabs.clearPinnedSessions`
drops them — on every pin `tabs.onUpdated` delivers, under the mute of an operation too (a pin is
never an action of the add-on, bar the pin of a sharing tab), on the pin of a sharing tab, and over
every pinned tab at the start of the add-on (§5) and at every window the browser opens (the grand
restore of `windows.onCreated`, once for its whole batch of windows: the pinned tabs of a restored
window are in by the time it reads, `BEHAVIOR-CREATE-TABS.md` §59), for the pins the add-on did
not see.

## 2. The tabs of a group are one block

The tabs of a group always sit next to each other: a contiguous run of indexes with no foreign
tab in between. Every operation keeps the block. A move into a group aims at an edge of the
block (the anchor follows `newTabPosition`), and when that edge is a sub-group the moved
tabs join it. A loaded and an unloaded group must behave the same.

The add-on moves tabs through `Tabs.moveNative` alone, and its answer names every tab that stands
where it was asked to, in the order of the list: `Tabs.move` gives the group to the tabs of the
answer, `Tabs.moveToWindow` and `Tabs.ensureSorted` hand the answer on as the tabs of the group.
The browser leaves out of the answer of `tabs.move` a tab it did not move, and there are two such
tabs (`BEHAVIOR-MOVE-TABS.md` §11):

- The only tab of a window that stays in it has nowhere to move. It stands where it was asked to
  all the same: the tabs that follow it in the list land right after it. `moveNative` puts it back
  into the answer, when the answer is shorter than the list: a tab that stays in its window and
  shares it with nothing but the tabs the same call brought from other windows. So a new group
  takes the only tab of its window — a group made in the popup, and the group the add-on makes for
  a new window (`createNewGroupWhenOpenNewWindow`).
- A tab sent across the edge of the pinned tabs is refused and stays outside the block. It stays
  out of the answer, and gets no group.

## 3. The options of a group set the state of its tabs

A tab that lands in an unloaded group by any route — a switch of groups, an unload, a move, an
add, the restore of a group or of a window, a sync, the start of the add-on — goes through the
options of the group:

- `muteTabsWhenGroupCloseAndRestoreWhenOpen` mutes it.
- `discardTabsAfterHide` discards it from memory, except an audible tab under
  `discardExcludeAudioTabs`, and except a tab that is empty by its real url (`tab.browserUrl`,
  `Utils.isUrlEmpty`): `Tabs.discard` skips such a tab — there is nothing to free, and a tab in
  reader mode discarded before its url has committed reports `about:blank` until it is activated
  (`BEHAVIOR-CREATE-TABS.md` §35); a skipped tab stays loaded until the next unload of its
  group.

A tab that lands in a loaded group with the mute option (a drag into its window included) gets
its sound back. The add-on's own mute (`mutedInfo.extensionId` is our id, `Tabs.setMute` with
`onlyMutedBySelf`) lives only while the group requires it: wherever the coupling brings a tab to
the state of a group without the mute option — a move, the opening of a group after the option
was turned off, a tab without a group — it is removed; a mute the user set in the browser is
touched only by the "restore when open" option. The speaker button of the popup mutes through
`tabs.update` too, and the browser marks it with our id: the add-on counts such a mute as its own
and removes it the same way — on purpose, the two cannot be told apart without keeping state.

The only coupling is `Groups.hideTabs` / `Groups.showTabs`; without a group (`null`) they just
hide or show, and that is how tabs without a group go in `groups.js` and `windows.js`. Hiding or
showing the tabs of a group past the coupling is forbidden. `Groups.hideTabs` does not touch an
already pinned tab at all, and it returns the tabs it hid: without the pinned ones, but with the
active tab of the window, which the browser refuses to hide (`Groups.apply` finds it in that list
and hides it in a second pass).

The exception is the tabs `createMultiple` (`hideUnloaded`) or `recreate` hides itself: with an
ordinary url they are born discarded; without a url, with `about:`, `data:`, a url over the
length limit or in reader mode (`about:reader`, created by the `openInReaderMode` flag) they are
born loaded, but a new tab has no sound.

## 4. Windows

The add-on acts in normal windows only. The "current" window of a user action — a hotkey, a
browser command, an external extension — is the normal window in focus,
`Windows.getFocusedNormalWindow`; with a private window or a `popup` window (the management
page in its own window) in focus there is no action. The one list past the normal windows is the
one the cleanup of temporary containers gets (`Containers.removeTemporaryUnusedBy`): a
container is removed only when no tab of the browser uses it, so the list comes from
`Tabs.removeUnusedTemporaryContainers` alone — every tab, the pinned ones and the windows of every
type, without sessions — at the start of the add-on and on the reopen of tabs in temporary
containers: a window of type `popup` holds a tab in a container like a normal one, and a container
removed under a living tab leaves the tab alive with the site data of the container wiped
(`BEHAVIOR-CREATE-TABS.md` §60, §61). Taken as given, not measured: a `popup`
window has no tab strip, a tab there cannot be clicked and has no context menu; a private window
is invisible to the add-on (`incognito: not_allowed`), `windows.getLastFocused()` rejects while
it is in focus (by the Firefox sources), and `windowTypes` is not read by that call (MDN). Tabs
that have no window of their own (a restore, the cloud, the archive — `Tabs.createMultiple`) get
one separately: the window of their group when it is loaded, else the window of the group's live
tabs — the kept tabs of the list (`createMissing`: the missing tabs of a group join its live ones,
§2), and for the tabs of closed windows any live tab of the group (`tryRestoreMissedTabs`: a
record may match none of them) — else the normal window in focus, else the first normal window by
id, `Windows.getFirstNormalWindowId`. The tabs of closed windows come back as soon as a window can
hold them: at the start of the add-on, after a window closes and after the browser opens a window
(the leader of the batch of `windows.onCreated`), one run at a time (`MissedTabs`,
`DESIGN-QUEUES.md` §2); the tabs of an unloaded group come back hidden.

`Groups.releaseWindow` takes the group off a window and shows the hidden tabs of that window
without a group: while a group is loaded they are hidden, and with no group in the window nothing
else would bring them back. `Groups.unload` calls it before it hides the tabs of the group, and
the cloud sync calls it for a loaded group the cloud archived (`DESIGN-CLOUD-UPLOAD.md` §7). The
start of the add-on comes to the same state by its own pass over the windows (`initializeGroups`,
§5). The restore of a closed window whose group is loaded in another window (`runGrandRestore`)
takes the group off the restored window by itself and does not show such tabs.

## 5. Start of the add-on

The add-on assumes the browser starts it once the browser itself is fully loaded: the windows,
the tabs and the native groups are restored by then. The one measured start,
`BEHAVIOR-CREATE-TABS.md` §55, had the windows there. A background that finds no normal window —
private and popup windows do not count — attaches no listener: `init` waits for
`windows.onCreated` and reloads the add-on. `initializeGroups` puts the windows and the tabs in
order. A group or a sub-group session left on a pinned tab — a pin the add-on did not see while it
was off, or one that landed between the read of a tab and the write of its group inside one
operation (`Tabs.move`) — is dropped (`Tabs.clearPinnedSessions`, §1),
and the mirror of the cache learns the pinned tabs by that read (`DESIGN-CACHE.md` §1). A live
tab whose session names an archived group is a
leftover of an archiving interrupted between the write of the storage and the closing of its tabs:
its copy already lives in the archive, and the start closes it — after the window sessions are put
in order, because a window left without visible tabs gets a temporary tab bound to the window's
group, and a stale session must not reach it. Not after a backup restore: the restored archives
hold no copies of the live tabs that were there before, so those tabs only lose their group. The
sync does not clean such leftovers, it closes only the tabs its own merge listed.

## 6. Other add-ons

Conflicts with add-ons of the same kind are possible (OneTab, Panorama Tab Groups, Tiled Tab
Groups and the like). The private mode is not supported on purpose (`"incognito": "not_allowed"`).

## 7. A backup restore

`restoreBackup` (`background.js`) materializes the live groups of the backup through
`Tabs.reconcile`: a saved tab takes an open tab of no group with the same address in the same
container, otherwise it is created (`Tabs.createMultiple`, §4). The container of each of the two is
`Tabs.getCookieStoreIdForCompare` (§9): the container a backup names the tab by. A container the
browser has is that container, a tab without one has none, every temporary container is one, and a
container that is gone is answered by the settings of the restored group, as the cleaning of §8
answers before a save. An id alone would not do: the data holds one entry for every temporary
container, and a tab of a container that is gone is saved by the settings of its group. So an open
tab of a temporary container, or of a container that is gone, is the tab the backup saved, and a
backup restored in its own profile with the clearing opens no tab twice. The settings of the group
are asked for nothing else: a group that reopens tabs in its container does not take an open tab of
another container for its own. A container that the restored groups, their tabs, the restored pinned
tabs or the restored default group name (§8) and the backup describes is taken by its description or
created (`Containers.toSupportedLook`, `findExistOrCreateSimilar`, §10), and all of those get the id
it has here (`AddonData.replaceContainerIds`), before the tabs are reconciled. That pass walks what
the restore brings in and nothing else: the groups the profile had name their containers by the ids
of this profile, and the same id in a backup is another container. So the pass comes first, over the
data as the backup holds it: the keys a restored group and the restored default group then take from
the default group of this profile (`DESIGN-DATA.md` §6) name their containers by the ids of this
profile too, and the pass never sees them.

For the same reason the match never looks at the id of a described container, though the profile may
have a container under it: another one, a temporary one, or one this very restore has just created.
A restore that trusted the id would open the tabs of one container with the cookies of another. The
price is paid in the profile of the backup itself: a container renamed or recolored after the backup
is not recognized, and the restore creates the former one anew. Only an id without a description is
taken as it is (the same `Containers.findExistOrCreateSimilar`, called without a description: the
browser has the id, else a temporary container stands in, one for an id), and `Tabs.reconcile` asks
for such ones: by then the data names the containers by the ids of this profile.

A backup file names no container without a description: a version before 6 left some of them out,
and the migration of the file describes each of those by its id (`DESIGN-DATA.md` §4). So two tabs
of one such container land in one container, tabs of two in two, and neither in a container the
profile happens to have under the id. A file or a gist of the format 6 that names a container
without a description was edited by hand, and the add-on does not mend it: a restore reads the id
as an id of this profile, a sync stops.

The backup may come from another version of the browser and describe a container by a color or an
icon this one does not have. The restore passes all the same, and the backup restored again finds
the container the first restore took or made: §10.

The tabs saved in temporary containers (`TEMPORARY_CONTAINER`) share one temporary container
created for the restore:
`reconcile` makes it at the first such tab it has to create and gives it to the rest.
Without clearing, the current groups stay as they are and only
the tabs of no current group are offered for adoption; with clearing, every tab is free.

The pinned tabs of the backup are created after the groups. One the profile has already is not
created again: a pinned tab with the same address in the same container. For both tabs the
container is `Tabs.getCookieStoreIdForCompare` (§9), asked with a clean group, and `Tabs.create`
opens the tab of the backup in the same one: none for the default one, whatever the browser calls
it, a temporary one for a container that is gone, and every temporary container is one. So a backup
restored in its own profile, any number of times, adds no copy of a pinned tab.

Then the
add-on reloads, and `initializeGroups` applies the sub-groups of the group loaded in each window
from the storage (`DESIGN-SUB-GROUPS.md` §6).

## 8. The containers the data names

The data names a container by its id in four places: the keys of a group (`newTabContainer`,
`catchTabContainers`, `excludeContainersForReOpen`), the tabs of a group, the default group,
which has the same keys and holds only those the user changed, and the pinned tabs a backup
carries (`pinnedTabs`), which are tabs without a group. Each module knows its own part:

- `containers.js` knows the containers of the browser and nothing of the data;
- `groups.js` knows where a group names a container. `Groups.replaceContainerIds` is the one place
  for it: it walks the keys and the tabs of one group, or the keys of the default group, and asks
  the caller for the id to hold instead of each. A caller may give a second function for the
  containers of the tabs, and that one is named the tab itself as well: the cleaning below has one
  rule for a key of a group and another for a tab, and the rule of a tab needs its address;
- `addon-data.js` knows the data as a whole, its groups, its default group and the pinned tabs
  of a backup (`AddonData.replaceContainerIds`, `getContainerIds`,
  `useBrowserDefaultContainer`), and walks each of them through the groups module: the pinned
  tabs as a group that has tabs and no keys.

Every pass over the containers of the data goes this way — what goes to a backup and to the cloud,
the mapped ids of a sync and the way back, the new ids of a restore, the cleaning of the
containers that are gone — so a place added to `Groups.replaceContainerIds`, or a part of the data
added to `AddonData.replaceContainerIds`, is added to all of them. The entries of the migration do
not use it: they are frozen.

The data with its containers is built by one call, `AddonData.load`: the cleaning and the
description of the containers go over everything the data names, so nothing that names a container
is added to the data after it. A backup asks that call for the pinned tabs; a sync does not, and
the cloud neither holds a pinned tab nor describes a container for one. A key `pinnedTabs`
somebody wrote into the gist by hand is not of the cloud: it waits aside before the sync walks
the containers of the gist (`DESIGN-CLOUD-UPLOAD.md` §7).

**A list of the containers that was not read is not an empty one.** `containers.js` reads the
containers of the browser, and its colors and icons (§10), when a context loads. When the browser
refuses a read, the module writes a warning into the log, waits 50 ms and reads again, for up to
30 seconds, as `extensions.js` reads the extensions. Its state is not there until the read
has passed, so nothing that imports the module runs (`DESIGN-MODULES.md` §2): the start of the
background does not begin, no listener is put on, no sync runs, and a page of the add-on waits the
same way. So wherever the add-on holds the list, an empty one means a browser without containers.
A list taken for empty because it was not read would make every container a container that is
gone: the cleaning below would take the containers out of every group, a sync would carry that to
the cloud, and a restore would create every container anew. Whether the browser ever refuses this
read is not measured. The 30 seconds are for a slow computer and a profile with many tabs. The
last refusal of a browser that has not answered by then is not one more warning: it is written as
an error, so the saved errors hold what the browser said, and it stops the load of the module: the
context does not start, its data stays as it was, and nothing more happens until the add-on is
loaded anew.

**An open tab may live in a container that is gone.** The browser lets a tab stay open in a
container that was removed (`BEHAVIOR-CREATE-TABS.md` §60), through a restart of the browser too
(§72). `Containers.get` gives no container for
such an id, and `Containers.isTemporary` says no: it is not a temporary one. The id does not go into
the data: wherever the tabs of a group are saved — the archiving of the group, its removal with the
undo, a backup and a sync (`AddonData.load`) — the group goes through the cleaning below first, so
no backup and no gist names or describes that container. The pinned tabs of a backup go through it
as well, as the tabs of a clean group. A pinned tab has no group whose settings would decide, so a
temporary container stands in for the one that is gone (§9).

**A read before the cleaning gives what the cleaning will leave.** A group names a removed container
until the cleaning has run, a tab of a closed window that waits for a window may name one for long,
and an open tab names one for as long as it lives. A reader that meets such an id names a fallback:
`Containers.get(id, fallback)` gives the container of the fallback when the browser has none for the
id. The fallback repeats the rule of the cleaning below: for the container of a group it is "no
container" (`Constants.NEW_GROUP.newTabContainer`, the value of `newTabContainer` of a group without
one), for a tab it is a temporary one, after the settings of its group have had their say
(`Tabs.getCookieStoreIdForExisting` with `temporaryIfGone`, which the cleaning itself asks, §9). An
exclusion of the reopening that names such a container does not hold, as after the cleaning, which
takes the id out of the list. So the title of a group, the container a new tab of the group gets
(`Tabs.getCookieStoreIdForNew`) and a tab that is opened (`Tabs.create`) are the same before the
cleaning and after it. Without a fallback `Containers.get` gives nothing for such an id: a backup
and a sync name none, they need the container as it is.

**A container that is gone leaves the data** (`Groups.replaceGoneContainers`). A key of a group and
of the default group loses it, and after the removal of a container the button and the menus, which
name the container of a group, are drawn anew for the groups that changed.

**A new look of a container is a change of its groups.** A container may get another name, color
or icon while the keys of its groups stay the same, and so may the temporary container when its
title changes (`Containers.on('updated')`, `'updated.temporary'`). For every group that opens its
new tabs in that container the groups module then does what it does after a removal: it tells of
the group by its event `updated`, with the keys of the containers as they are, and draws the
button and the menus anew. The event is for those who show the container itself: a plugin gets
`group-updated` with the container as it is now. An open page of the add-on hears the containers
directly (`Containers.on('changed')`) and gives the new look to every tab it shows: of a group, of
no group, and of an archived group, whose tabs it holds frozen and so makes anew.

**A container that became a temporary one leaves the keys too.** The data names every temporary
container by one entry, `TEMPORARY_CONTAINER`, and never by its id: such a container lives only
while a tab is in it. An ordinary container becomes a temporary one when the user gives it the
name of one, and `containers.js` tells of that as of a removal (`removed`). The cleaning takes it
the same way: a key of a group and of the default group loses the id, and a saved tab is named by
`TEMPORARY_CONTAINER`, as any tab saved in a temporary container, whatever the settings of its
group (§9). A key that holds `TEMPORARY_CONTAINER` itself, of a group that opens its new tabs in
temporary containers, stays. The group does not get that entry in place of the id: it would open
every new tab in a new container, which the user did not choose for it. A container that becomes
temporary by a change of the title setting gives no `removed`: the next run of the cleaning takes
it.

A saved tab — one of an archived group, or one of any group a restore or an undo is about to open —
stays, whenever the container was found gone: the container was removed just now, the start of the
add-on found it gone, the removal of a group is undone, or a group is saved with an open tab of such
a container (above). A tab of the user is not removed for a container: another add-on may have
removed it, or it may be gone for years, as in an archive of an older version. Which container the
tab gets is §9: the cleaning asks the question of an open tab, `Tabs.getCookieStoreIdForExisting`,
with the saved tab itself, as `Tabs.create` asks it of the tab it creates. So the settings of its
group decide for a tab of the web, and a temporary one stands in where they keep the container of a
tab; a tab of another address is answered by its address. With the id of the container alone every
tab of a removed container would read as a tab the group does not decide for, and a page of the web
would get a temporary container in a group that reopens tabs in its own. The data holds
`TEMPORARY_CONTAINER` for that, as for any tab saved in a temporary container, and the container
itself is made when the tab opens (`Tabs.create`).

The cleaning is three functions of `groups.js`, each with its own subject:

- `Groups.replaceGoneContainers` — one group. It changes the object it is handed and tells whether
  it changed it. It is called by the code that is about to save or to open a group that does not
  come clean from the storage: one with open tabs (the archiving, the removal with the undo,
  `AddonData.load`) or one from outside (the undo of a removal). `AddonData.load` hands it the
  pinned tabs of a backup too, as the tabs of a clean group;
- `Groups.replaceGoneContainersInDefaultGroup` — the value of the default group setting, the same
  way, and a key that is left as a clean group has it leaves the value;
- `Groups.replaceGoneContainersInStorage` — what the add-on stores, the groups and the default
  group. It alone saves, in a turn of the queue of the groups, and gives the groups as it left them.
  It runs when a container is removed (`Containers.on('removed')`) — the background puts it on with
  its other listeners, at the end of its start (`Groups.addListeners`) — and once in the start,
  right before those listeners: for the containers removed while the add-on was off or starting. The
  start puts its data in order first and hears the browser after that, so no listener of the
  background hears what that run saves. Before that run the start reads the groups as they are: the
  readers above give what the cleaning will leave. A container removed between that run and the
  listeners waits for the next removal or the next start.

The dialog of a group on a page (`edit-group.vue`) works on a copy of the group, or of the default
group, made when it opens, and keeps a snapshot of that copy: a save sends the keys where the two
differ, the ones the user changed. When the containers change it runs
`Groups.replaceGoneContainers` over both, by the event that brings it the new list of the
containers. The dialog shows what the storage holds by then, and a key the user did not touch
stays equal to the snapshot and out of the save: it does not overwrite what the group got while
the dialog was open. The dialog takes the container of the group out of its exclusions when the
user picks that container, not when the cleaning changes it, so the exclusions of the copy stay
those of the storage.

The dialog itself never changes the copy apart from that cleaning: the copy differs from the
snapshot only by what the user did. The export to the bookmarks needs a permission the user may
not have given. The checkbox is on when the group holds the option and the permission is there,
and only a click changes the key: a click that turns it on asks for the permission first and
leaves the key as it was when the user refuses. So a group that holds the option without the
permission keeps it through a save: whoever exports asks for the permission itself
(`bookmarks.js`).

**What a save brings is cleaned where it is written.** A dialog saves what it held when it
opened, so the keys it sends may name what is gone by then: a container, or the group a group
sends the tabs no rule caught to (`moveToGroupIfNoneCatchTabRules`). `Groups.update` and
`Groups.updateDefault` run both cleanings over the keys they are about to write, inside their turn
of the queue of the groups, where the containers and the groups are those of that moment:
`Groups.replaceGoneContainers`, and its twin for the reference to a group,
`Groups.replaceGoneGroups` — a key that names a group that is gone loses it. The event `updated`
carries the keys as they were written. A restore uses the same function for the groups it brings
and for the default group it brings: a group that neither the add-on has nor the restore brings
leaves them. The removal of a group takes its id out of the groups and of the default group
itself (`Groups.remove`).

The cleaning does not touch a tab that is open in the browser: what becomes of it is §9.

## 9. The container of a tab in a group

Two settings of a group decide which container a tab of the group lives in: `newTabContainer`, the
container of the group, and `ifDifferentContainerReOpen`, "reopen a tab of another container in the
container of the group", with its exclusions `excludeContainersForReOpen`.

**Two questions.** A tab without a container in a group that has one may be a new tab, which has
no container yet, or a tab that has lived without one for long: opened before the group got its
container, brought by a sync, a backup or the archive, opened by a link of a page without a
container. The settings do not tell the two apart, so the add-on asks two questions, each by a
function of its own in `tabs.js`:

- may an open tab stay in its container: `Tabs.getCookieStoreIdByUrl`, the core, and its entries for
  the code that holds the ids of the browser (below, "The core and its entries");
- which container a new tab has to be in: `Tabs.getCookieStoreIdForNew`.

| The tab is in | An open tab may stay | A new tab gets |
| - | - | - |
| the container of the group | yes | the container of the group |
| a temporary container | yes | that temporary container |
| no container, the option is off | yes | the container of the group |
| no container, the option is on | no; yes when "no container" is among the exclusions | the container of the group; none when "no container" is among the exclusions |
| another container, the option is off | yes | that container |
| another container, the option is on | no; yes when it is among the exclusions | the container of the group; that container when it is among the exclusions |

The questions differ in one row, no container with the option off: for a new tab it means "no
container was chosen yet", for an open one it is the container the tab lives in. For a group
without a container "the container of the group" is no container: with the option on a tab of
another container loses its container there. An open tab that may not stay is closed and created
anew in the container of the group: the copy lives in another container, without the site data of
the first one.

A new tab without a container stays without one in a group that excludes "no container", on
purpose. The page of a conflict (below) writes that exclusion when the user chooses to open the
address without a container: the other add-on then creates its tab without a container, which is a
fresh tab to STG (below), and the group has to leave it alone. A new tab that got the container of
the group there would start the dispute with that add-on anew.

**A fresh tab.** The question of a new tab is asked of a tab in two cases. The add-on creates it as
a new tab of a group: it is born in the container that question gave and needs no mark (below, "Who
creates a tab says whether it is new"). Or it is a fresh tab: one the browser opened, in which no
page of the web has loaded yet. The add-on tells it by a mark, which a tab gets when its
`tabs.onCreated` meets every condition of the table and its session holds no group. The code names
such a tab `fresh`, never `new`: `new` there is the new tab of a group.

| The condition | The tab it leaves out | Why that tab is an open one |
| - | - | - |
| the add-on has finished its start | one created while the add-on was starting | its event waited for the listeners and came with the snapshot of the birth of the tab (`DESIGN-LISTENERS.md` §2): what the tab has loaded since, the add-on does not know |
| the tab has no opener | one a page opened: `window.open`, a link opened in a new tab | the browser gave it the container of that page already (`BEHAVIOR-CREATE-TABS.md` §76, `BEHAVIOR-OPENER.md` §22), and the user is used to that |
| the tab has no container | one created in a container | the two questions give a tab in a container one answer, and the read of its session costs a call of the browser |
| its address is not of the web | one born on its address: created discarded, a background tab of a window the browser brought back (`BEHAVIOR-CREATE-TABS.md` §27, §46) | a page of the web is in it already |
| the tab is not pinned | a pinned one | the pinned tabs are outside the logic (§1) |
| its session holds no group | one the browser brought back after it was closed: its session comes with it and is read in `tabs.onCreated` already, and it has no opener (`BEHAVIOR-CREATE-TABS.md` §29, `BEHAVIOR-OPENER.md` §15) | it was a tab of a group |

Any other tab is an open one. A tab of Ctrl+T has neither a container nor an opener, also when the
active tab is in a container (`BEHAVIOR-CREATE-TABS.md` §76, `BEHAVIOR-OPENER.md` §22), so it is
fresh.

A tab is fresh until a page of the web loads in it, or until it is closed. What it
shows before that does not matter: an empty page, a page of the browser, the page of an add-on
that replaced the new tab page, which a tab of Ctrl+T shows 16 ms after its birth with no request
(`BEHAVIOR-CREATE-TABS.md` §77). So a fresh tab is told by the same notion as a tab a group decides
for, the address of the web (below), and the add-on keeps no list of "empty" addresses: what a new
tab shows is up to the browser and to other add-ons. The mark lives in the memory of the
background and does not outlive a restart of the add-on: after it no tab is fresh.

The mark is a set of the ids of tabs in `tabs.js`. One place sets it, three take it off, one reads
it, and there are no others:

- `Tabs.onCreated` sets it, at once, before it waits for anything, by the snapshot of the event,
  and starts the read of the group from the session of the tab right there (`Cache.loadTabGroup`,
  `DESIGN-CACHE.md` §4). The handler then waits 50 ms (`DESIGN-EVENTS.md` §1), and while nothing
  holds the request of a tab, the event with its address comes 19–36 ms after `tabs.onCreated`
  (`BEHAVIOR-CREATE-TABS.md` §23): a mark set after the wait would land on a tab that has shown
  its page already, and stay there. `tabs.onCreated` comes before every event of the tab with an
  address, so a mark set in the event itself is always there before anything takes it off.
- `processCreated`, after that wait, takes it off a tab the add-on created itself and off a tab
  whose session holds a group. Neither is known at the event: the add-on notes its own tab when
  `tabs.create` has answered, in the same millisecond as the event (`BEHAVIOR-CREATE-TABS.md`
  §23), and the read of a session takes a few ms. It does so before it drops the tabs of a window
  it does not track, so the tab of a new window keeps the mark.
- `Tabs.onUpdated` takes it off, as its first step and before every skip, when the tab shows a
  page of the web. The add-on gets that event whether it hears the requests or not, of a tab whose
  events it skips too. The address decides and not the end of the load: between the two the tab
  shows the site already, and a click on a link there is a request of an open tab.
- `Tabs.onRemoved` takes it off: the id would stay in the set until the add-on restarts.
- `onBeforeTabRequest` reads it, `Tabs.isFresh`, once, right after it has waited for
  `processCreated` (`Tabs.waitOnCreated`): until then the mark may still stand on a tab of the
  add-on's own. The request does not take the mark off. Between a request and the event with the
  address the tab is still empty, and the only reader in between is a second request of the same
  tab: a step of a redirect (`BEHAVIOR-CREATE-TABS.md` §25), or an address typed before the load
  ended. Both are requests of a tab that is fresh still: taken off at the first request, the mark
  would be gone when the address after the redirect is caught by another group. And a request
  after which nothing loaded leaves the tab empty, that is fresh.

A move into a group does not read the mark (below, "Who asks which question").

What comes of it on every way a tab appears:

| The tab | The mark |
| - | - |
| created by the add-on, `Tabs.create`: a new tab of a group, a saved tab, the copy of an open one | in a container: not set; without one: set, and taken off as a tab of the add-on's own |
| created by the add-on in a temporary container: the menus, the hotkey | not set |
| a page of the add-on opened past `Tabs.create` (the options, the manager, the welcome page), a tab the page of a conflict created | set; stands until the first page of the web |
| the tab of a new window, opened by the user or by `Windows.create` | set, and kept though the add-on drops the tabs of that window in `processCreated`; its first site opens in the container of the group of the window, which the only tab of a window gets too (§2) |
| Ctrl+T | set; its first request reads "fresh" |
| opened by a page: `window.open`, a link opened in a new tab | not set: it has an opener |
| brought back by the browser: a tab, a window | the active one: set, and taken off for the group in its session; the other tabs of the window: not set, they are born on their addresses |
| created by another add-on with an address | set; the request reads "fresh", and while no group needs the requests the event with the address takes it off 19–36 ms later |
| born discarded on an address of the web | not set |
| moved from another window | no `tabs.onCreated` comes, the mark stays with the id |
| created while the add-on was starting; there before the start | not set |

**A group decides for a tab of the web alone.** A group can reopen an open tab only where the
add-on sees its load, and the request handler sees the addresses `http` and `https` alone
(`BEHAVIOR-CREATE-TABS.md` §21). So the question of an open tab is answered by the address of the
tab first (`Utils.isWebUrl`, `Utils.isBrowserPageUrl`):

| The address of the tab | An open tab: a request, a move into the group | A tab that is created from a saved one, saved, or uploaded |
| - | - | - |
| `http`, `https`, and the source of such a page, `view-source:http…` | the table of the two questions | the same |
| `about:blank`, `about:newtab`, `about:home` | stays | its own container |
| any other `about:` | stays | no container |
| `data:`, `file:`, a page of an extension, any other | stays | its own container |

- A page of the browser, `about:`, has to live without a container: in one it may work badly. The
  add-on cannot open such a tab anew, the browser refuses these addresses to an extension
  (`BEHAVIOR-CREATE-TABS.md` §16), so "no container" holds where the tab is created or named: the
  page the add-on opens in place of a saved one opens without a container, and the tab goes to
  the cloud without one.
- The empty pages stand apart: a new tab the add-on created in the container of the group, still
  empty, would lose that container in the cloud.
- A tab that shows the source of a page of the web is a tab of that page, with no case of its
  own. Its request comes to the handler without `view-source:` (`BEHAVIOR-CREATE-TABS.md` §21), so
  a group that reopens it at a request opens the page itself; moved into a group, created from a
  backup, the archive or the cloud it stays a tab of the source, in the container the group gives
  it.
- A tab in reader mode is judged by the page it reads (`Tabs.getPageUrl`), the page the add-on
  opens in place of an address the browser refuses by the address it keeps.

The question of a new tab does not look at the address: it is asked when the add-on creates a new
tab and when a fresh tab makes a request, which goes to the web.

**The core and its entries.** `Tabs.getCookieStoreIdByUrl`, the core of the question of an open tab,
gives the container of the tab when the tab may stay and the container of the group when it may
not, and answers by the address first, as the table above says. It knows no container of the
browser: it compares what it is handed, the container context — the address and the container of
the tab, the container of the group, the name of "no container", whether the container of the tab
is a temporary one, the option and the exclusions. For a tab of the web it asks
`getCookieStoreIdByGroup`, which goes by the settings of the group alone. So a sync asks it with the
names of its merge (`DESIGN-CLOUD-UPLOAD.md` §7), and the rule is one for the add-on and for a sync.
The code that holds the ids of the browser asks through the entries, which add what is known of the
browser: a container of the group that is gone reads as no container, and an exclusion that names a
container that is gone does not hold (§8):

- `Tabs.getCookieStoreIdForExisting` — the container of a tab that is created or saved. With
  `temporaryIfGone` a container that is gone is answered by a temporary one (below, "A container
  that is gone");
- `Tabs.getCookieStoreIdForReopen` — the container a request or a move into a group leaves a tab in.
  An open tab whose address is not of the web always stays, a page of the browser in a container
  too, since it cannot be opened anew.

The entries always get a group, with its three settings, and refuse one that lacks any of them
with an error. A tab of no group is asked as a tab of a clean group, `Constants.NEW_GROUP`, which
has no container and keeps the containers of its tabs: so are asked the pinned tabs of a backup,
and so asks `Tabs.create` of a tab that carries no settings of a group.

**Who asks which question.**

- A request of a tab, `onBeforeTabRequest`, a `GET` one: a fresh tab gets the answer of the question
  of a new tab; any other is asked whether it may stay, and is opened anew when it may not. So in
  both places of the handler: for the group of the tab, and for the group whose rule caught the
  tab, where the handler decides whether the tab would have to be opened anew.
- A move into a group, `Tabs.move`, asks whether the tab may stay, and does not read the mark. A
  tab with the mark shows an address that is not of the web, and such a tab the move leaves as it
  is: an empty fresh tab and a tab on a page of an extension enter the group as they are and get its
  container at their first request. One tab is fresh to a move: the one a rule of another group
  caught at its first request. The request is let go and the move comes 100 ms later, when the page
  may have loaded and the mark is gone, so the request hands the move its answer in the key
  `freshTabIds` (`DESIGN-PARAMS.md` §2): the ids of the moved tabs that were fresh at their
  request, of which the move asks the question of a new tab. It is a set and not a flag of the
  call: the request puts the caught tabs of one group into a batch, which moves them by one call,
  and a batch may hold a fresh tab next to an open one. The key `auto` would not do: every move by a
  catch rule has it, a move of a tab that has been open for long too.
- Both ask through `Tabs.getCookieStoreIdForReopen`, which asks each tab its own question.
- A creation, `Tabs.create`: below.
- The menu "new tab in the container…" of the pages offers the containers a new tab of the group
  stays in: it asks the question of a new tab in each of them.

**Who creates a tab says whether it is new.** The container of a created tab is decided in one
place, `Tabs.create`, by the settings its caller hands with the tab next to the id of the group. It
asks of every tab the question of an open tab, `Tabs.getCookieStoreIdForExisting` with
`temporaryIfGone`: a tab comes with a container of its own. Whether the tab is a new one only its
creator knows, and it says so by a key of the tab, `asNew`: of such a tab `Tabs.create` asks the
question of a new tab first, `Tabs.getCookieStoreIdForNew`, and the question of an open tab then
leaves that answer as it is, since a tab may stay in it. Two functions of `tabs.js` put into a tab
what it takes from its group into `Tabs.create`; each takes one tab or a list and gives the same
back:

- `Tabs.assignGroupKeysForNew` — for a new tab of the group: the id of the group, the three
  settings and `asNew`;
- `Tabs.assignGroupKeysForExisting` — for a tab that comes with its container: the id of the group
  and the three settings.

A new tab is created by `Tabs.add` — the "new tab" button of the pages, "open the link in the
group" and a bookmark into a group; the container its caller names, the menu "new tab in the
container…", lies in the tab, and the question of a new tab is asked in it —, by `Groups.apply` for
a group that is shown without a tab, by `Tabs.createTempActiveTab`, the tab that stands in for the
tabs of a group left without any, which reads the group of its window from the storage for that, by
the tabs of a folder of bookmarks (`menus-bookmark.js`), and by the page a click on the notification
of a conflict opens (below), whose call is written down in the notification with what the group
gave then.

With a container of its own a tab comes from a backup (`Tabs.reconcile`), from the undo of a
removal (`Groups.restore`), from the archive (`Groups.archiveToggle`), from a closed window
(`Windows.tryRestoreMissedTabs`), and from a request and a move into a group, which open a tab
anew in the container the questions gave.

A sync is the one exception, on purpose: it hands the id of the group alone, and a tab that carries
no settings of a group is a tab of a clean group to `Tabs.create`, so it opens in the container it
names. The cloud has named that container by the settings of the group already
(`DESIGN-CLOUD-UPLOAD.md` §7).

**The page of a conflict.** Another add-on may open a tab in a container of its own again right
after a request has reopened it. When that happens to a visible tab a second time within 10 seconds
for one address, the add-on opens its page in place of the tab (`help/open-in-container.html`), in
the container the request gave, and the user chooses there where the address opens. For a group
that opens its new tabs in a temporary container that answer is the entry
`TEMPORARY_CONTAINER`, which the browser does not know, and `Tabs.create` has made a temporary
container for the page itself. So for that entry the page loads the address in its own tab: it
never asks the browser for a tab in `TEMPORARY_CONTAINER`. The page does not use `containers.js`:
a page in a container has a `BroadcastChannel` of its own (`BEHAVIOR-CREATE-TABS.md` §19) and
would never hear what the background tells of the containers. It asks the browser for a container
at every check, when it loads and when the user comes back to it, and so notices one that was
removed meanwhile.

The page offers only what the settings of the group can do. A tab the page opens in the other
container is to the add-on a fresh tab in the group, and its first request takes it back into the
container of the group, unless the group excludes that container; and the exclusions are read only
for a group with the option on. So the button of the other container works only with the box
"exclude this container for the group" ticked, and that box is there only for a group with the
option on. For a group with the option off the page leaves one way, the container of the group: an
exclusion written there would lie in the group unseen and do nothing. The page reads the group at
every check, as it asks for the containers, and shows the box and the buttons by the option as it is
then: an option turned on or off while the page was open holds from the next check.

**A container that is gone** (§8). A tab of a removed container is a tab of another container, and
the question of an open tab decides, by the settings of the group as the user set them; an
exclusion that names the removed container does not hold. One thing is added. Where the tab may
stay in its container, an open tab stays as it is, under the id of the removed container. A tab
that is saved or created cannot keep a container the browser has not: a temporary one stands in,
so a tab that was in a container stays in one. `Tabs.getCookieStoreIdForExisting` gives that answer
when it is asked with `temporaryIfGone` (`DESIGN-PARAMS.md` §2); asked without it, it gives the id
as it is. The table is of a tab of the web; a tab of another address is answered by its address
first (above): it stays, and saved or created it gets a temporary container, a page of the browser
none.

| The group | An open tab: a move into the group, a request | A tab that is saved or created |
| - | - | - |
| has a container, the option is on | is reopened in the container of the group | the container of the group |
| has no container, the option is on | is reopened without a container | no container |
| has a container, the option is off | stays | a temporary container |
| has no container, the option is off | stays | a temporary container |

A tab is saved by the cleaning of §8 and created by `Tabs.create`, and both ask
`Tabs.getCookieStoreIdForExisting` with `temporaryIfGone`, each with the tab itself, its address
included: a tab that was saved and is opened later lands where a tab opened at once does.

`Tabs.getCookieStoreIdForCompare` gives the container the data names a tab by: its own container
when the browser has it, the entry of the temporary container for every temporary one, and for a
container that is gone the answer of `Tabs.getCookieStoreIdForExisting` with `temporaryIfGone`. By
it a saved tab and an open tab are told to be one tab (§7).

## 10. The container a description names

A backup and a gist come from another profile, where the ids of the containers mean nothing here.
So they describe every container they name by its name, color and icon, and the add-on decides
which container of this browser each description names. One function decides it for a restore and
for a sync, `Containers.toSupportedLook`: it takes a description together with all the descriptions
of the same data — every container of the backup file or of the gist — and gives the look, that is
the name, the color and the icon, its container has in this browser.

The colors and the icons belong to the browser, and they differ from version to version and from
fork to fork: a name is added, renamed or removed. The browser refuses to create a container with a
name it does not have (`BEHAVIOR-CREATE-TABS.md` §74). The add-on keeps no list of its own: it asks
the browser for its colors and icons once per context (`contextualIdentities.getSupportedColors`,
`getSupportedIcons`), and a color or an icon is known when the browser names it. A description
without a color or an icon has one the browser does not know.

**The decision** has two steps, and the answer depends on nothing but the descriptions of the data,
the lists of the browser and the looks of its containers: no state is kept between two calls.

1. **The look as it is described.** A description keeps its own look when a container of the
   browser has exactly that name, color and icon, or when the browser knows both the color and the
   icon. Name, color and icon are always compared whole: another icon is another container, and a
   container is never taken because it is merely alike.
2. **The first look nothing has taken**, for a description whose color or icon the browser does not
   know. The looks of the browser are tried in the order of its lists, the part the browser does
   not know first: an unknown icon goes through all the icons with the color as it is, and only then
   through the other colors; an unknown color the other way round. The first look no description of
   this data has is the one.

The description then names the container of the browser that has its look, and when there is none,
a container with that look is to be created. The temporary containers are never taken. Of the
containers that look the same the first one is taken, by a restore and by a sync alike: the first
in the order the browser gave when the add-on read the containers. The user can move a container
in the settings of the browser, and the browser tells of that by no event, so the order holds
while the add-on works, and after its next start the first one may be another.

What follows from it:

- **Two descriptions never land in one container.** A browser that does not know `robot` gives it
  the first icon, and when the data also describes a container by that first icon, `robot` gets the
  second one. Only descriptions that are the same share a container: they are one description.
- **The same data gives the same answer again**, whatever order the data holds the descriptions in:
  they go in one order of their own. So a backup restored again creates nothing, and the next sync
  finds the container the last one created: it has the look step 2 gives.
- **The add-on never guesses.** Where the browser cannot show a container as it is described, the
  description gets a container of its own, with the same name, and never one the user made for
  something else.

**Examples.** All containers are `Work`, orange; the browser does not have the icon `robot`, its
first icons are `fingerprint` and `briefcase`.

| The data describes | The browser has | What the description gets | Step |
| - | - | - | - |
| `briefcase` | `briefcase` | that container | 1 |
| `briefcase` | `gift` | a new one, `briefcase` | 1 |
| `robot` | `gift` | a new one, `fingerprint` | 2 |
| `robot` | `gift` and `fingerprint` | the one with `fingerprint` | 2 |
| `robot` | nothing | a new one, `fingerprint` | 2 |
| `robot` and `fingerprint` | nothing | a new `fingerprint` for `fingerprint` (1), a new `briefcase` for `robot` (2) | 1, 2 |

**What it costs.** The look of step 2 depends on what the data describes and on what the browser
knows, so it moves when either changes: the data gets a description with the very look a container
was given, the data loses a description whose look came before that one, or the browser is updated
and learns the icon. The description then names another container, the tabs of the groups open in
it anew, and the former container stays in the browser with its cookies. For a sync that is
`DESIGN-CLOUD-UPLOAD.md` §5.

`Containers.toSupportedLook` creates nothing and keeps nothing: it is asked anew wherever the look
is needed. A restore takes or creates the container of a look at once
(`Containers.findExistOrCreateSimilar`); a sync creates one only when the merged local data names it
(`DESIGN-CLOUD-UPLOAD.md` §7). A restore hands it every container the backup file describes, the
ones the user left out in the restore dialog too: the look depends on the file, not on what is
restored from it. One string stands for a name, a color and an icon wherever containers are compared
by them, `Containers.getLookKey`.

**This is deliberate and no bug.** A container is told by its whole look alone, and nothing is
remembered between two restores or two syncs. The price above is accepted: tabs opened anew once for
a change, and nothing of the user lost. Two ways look like an improvement and are not taken, because
each brings more states than the code can answer for: the user may rename a container or make a new
one at any moment, and the browser may be updated in between.

- **A memory of which container was taken for which description.** It keeps a container the same
  one through a change of its look. But once the user renames such a container and makes a new one
  with the former look, the memory holds the description for the first, the second goes up under
  the same description, and the gist is uploaded at every sync while the tabs get copies. A memory
  also has to be kept, cleaned, saved and restored.
- **Taking the only container with the same name and the same known part**, where the browser does
  not know a color or an icon. It is a guess: that container may be another one, and the tabs open
  with its cookies. And the answer stops being the same for the same data: a container created for
  one description counts as fitting another one the next time, so a backup restored again creates
  one more container or swaps two.

A temporary container cannot stand in either: `DESIGN-CLOUD-UPLOAD.md` §7.
