# containers Specification

## Purpose

The containers of the browser as the add-on works with them ([containers.js](/addon/src/js/containers.js)): the
events it raises about them, the temporary container, and what becomes of a group and of a tab when the container
they name is gone.

### Terms

| Term | Meaning |
| - | - |
| ordinary container | a container of the browser that is not a temporary one |
| temporary container | a container the add-on creates for a tab and removes when no tab is left in it; it is told by its name: the title the setting `temporaryContainerTitle` holds and the number of the container |
| the temporary container | the entry `temporary-container` the add-on holds in place of every temporary container: in a key of a group, in a saved tab, in the list of the containers a page shows |
| container that is gone | an id of a container the data of the add-on names, while the browser has no container with it |
| container of a group | the container a group opens its new tabs in, the key `newTabContainer`; a group may have none |

## Requirements

### Requirement: The add-on tells of the containers by events

The background SHALL raise the events of `Containers.on` for every context (as in the spec `settings`), its own too:
`added` with the container, `updated` with its id and the changed fields and `removed` with its id, each of an
ordinary container, and `updated.temporary` with the temporary container when its title changes. Each is followed by
`changed` with the ordinary containers and `changed:keys` with their ids. A handler finds the new state in its context.

#### Scenario: A container is created, renamed and removed

- **WHEN** an ordinary container is created, then renamed, then removed
- **THEN** the handlers of the background and of an open page get `added` with the container, `updated` with its id
  and the new name, `removed` with its id, in this order, each followed by `changed` and `changed:keys`; when a handler
  is called, the containers its context gives are those the event has left

#### Scenario: A temporary container comes and goes

- **WHEN** the add-on creates a temporary container, and it is removed
- **THEN** no event comes, and a page knows the container as a temporary one while it is there

#### Scenario: A container is renamed into a temporary one and back

- **WHEN** an ordinary container gets the name of a temporary container, and then its former name
- **THEN** the handlers get `removed`, then `added`, each followed by `changed` and `changed:keys`

#### Scenario: The title of the temporary container is changed

- **WHEN** the setting `temporaryContainerTitle` is saved as `Tmp`, and the browser has no temporary container
- **THEN** the handlers get `updated.temporary` with the temporary container named `Tmp`, then `changed` and
  `changed:keys`, and a page gives the temporary container by the name `Tmp`

### Requirement: A container that is gone leaves the groups

A key of a group or of the default group that names a container that is gone SHALL lose it: the group is left without
a container, and its lists of the caught and of the excluded containers hold that container no more. The add-on does
it when a container is removed, and once at its start, for the containers removed while it was off or starting. The
button of the add-on and the menus are drawn anew for the groups that changed.

#### Scenario: The container of a group is removed

- **WHEN** a group opens its new tabs in the container `Work`, and that container is removed
- **THEN** the item of the group in the menu of a tab, which named the group as `[Work] Group`, names it as `Group`

#### Scenario: A container is removed while the add-on starts

- **WHEN** the storage holds a group that opens its new tabs in a container, and the container is removed during the
  start of the add-on, before the add-on hears the containers
- **THEN** once the start is over the group in the storage has no container

### Requirement: A read of a container that is gone gives what the cleaning will leave

Until the data is cleaned, a reader SHALL get what the cleaning will leave. A group that names a container that is
gone reads as a group without a container. A tab of such a container gets its container by the settings of its group,
as a tab of any other container does; where they keep the container of a tab, a temporary one stands in. A tab is
never removed for its container, and a tab that is open stays as it is.

#### Scenario: The title of the group

- **WHEN** a group names a container that is gone as the container of the group, and its title is built with the
  container
- **THEN** the title names no container, while the title of a group whose container the browser has names it

#### Scenario: A new tab of the group

- **WHEN** a tab without a container opens in a group that names a container that is gone as the container of the group
- **THEN** the tab gets no container

#### Scenario: A tab is created under a container that is gone

- **WHEN** a tab that names a container that is gone is created in a group of a row of the table
- **THEN** the tab opens in the container the row names

| The group | The tab opens in |
| - | - |
| has a container and reopens tabs in it | the container of the group |
| has no container and reopens tabs | no container |
| has a container and keeps the containers of tabs | a new temporary container |
| has no container and keeps the containers of tabs | a new temporary container |

### Requirement: The title of a group follows the name of its container

The button of the add-on and the menus name a group together with the container of the group. When that container
gets another name, and when the title of the temporary container changes for a group that opens its new tabs in a
temporary container, they SHALL be drawn anew with the new name.

#### Scenario: A container is renamed

- **WHEN** a group opens its new tabs in the container `Work`, and that container is renamed to `Job`
- **THEN** the item of the group in the menu of a tab names the group as `[Job] Group`

#### Scenario: The temporary container gets another title

- **WHEN** a group loaded in a window opens its new tabs in a temporary container, and the setting
  `temporaryContainerTitle` is saved as `Tmp`
- **THEN** the title of the button of that window begins with `[Tmp] Group`

### Requirement: The temporary container has a color the browser has

The temporary container SHALL carry the name of a color the browser gives a container, so that the pages of the
add-on draw its icon as they draw the icon of a temporary container of the browser.

#### Scenario: The color of a temporary container

- **WHEN** the add-on creates a temporary container
- **THEN** the browser names its color as the temporary container names its own

#### Scenario: The icon in the dark theme (manual)

- **WHEN** the dark theme of the add-on is on, and a group opens its new tabs in a temporary container
- **THEN** the icon of the container at the group in the popup has the color of the text

### Requirement: Foreign data names a container of the browser by its description

A backup and the cloud describe a container by its name, color and icon. For each description the add-on SHALL take the
container of the browser with the same three. When there is none and the browser has not the color or the icon, the
description gets the first look of the browser no other description of the data has, and the container with that look
is taken. A container that is lacking is created. Descriptions that are the same name one container, other ones never
share one.

#### Scenario: The container a description names

- **WHEN** a backup describes the container `Work`, orange, by the icon of a row of the table, a restored group opens
  its new tabs in it, the profile has the containers of the row and no other one named `Work`, and the backup is
  restored
- **THEN** the group names the container of the row, and no other container is created

| The case | The backup describes by | The profile has | The group names |
| - | - | - | - |
| the same container | `briefcase` | `Work`, orange, `briefcase` | that container |
| another icon the browser has | `briefcase` | `Work`, orange, `gift` | a new `Work`, orange, `briefcase` |
| an icon the browser has not, a container with another icon | `robot` | `Work`, orange, `gift` | a new `Work`, orange, with the first icon of the browser |
| an icon the browser has not, a container with the first icon | `robot` | `Work`, orange, `gift` and `Work`, orange, with the first icon of the browser | the one with the first icon |

#### Scenario: The color and the icon of a created container

- **WHEN** a backup describes the container `Work` by a color and an icon of a row of the table, a restored group opens
  its new tabs in it, and the profile has no container `Work`
- **THEN** the browser gets one container `Work`, with the color and the icon of the row

| The backup describes | The container has |
| - | - |
| the color `orange`, the icon `briefcase` | the color `orange`, the icon `briefcase` |
| the color `orange`, the icon `robot`, which the browser has not | the color `orange`, the first icon of the browser |
| the color `magenta`, which the browser has not, the icon `briefcase` | the first color of the browser, the icon `briefcase` |
| neither a color nor an icon | the first color and the first icon of the browser |

#### Scenario: Two descriptions the browser cannot tell apart

- **WHEN** a backup describes two containers `Work`, orange, one by the icon `robot`, which the browser has not, and
  one by the first icon of the browser, in the order of a row of the table, a group of it opens new tabs in each, the
  profile has no container `Work`, and the backup is restored
- **THEN** two containers are created: the group of the description with the first icon names the one with the first
  icon of the browser, and the group of the other names one with the second icon of the browser

| The order in the backup |
| - |
| the one with the icon the browser has not goes first |
| the one with the icon the browser has not goes last |

#### Scenario: Two descriptions that are the same

- **WHEN** a backup describes the container `Work`, orange, with the icon `robot`, which the browser has not, under two
  ids, a group of it opens new tabs in each, the profile has no container `Work`, and the backup is restored
- **THEN** one container is created, and both groups name it

#### Scenario: A temporary container is not taken

- **WHEN** the profile has a temporary container, a backup describes a container by the same name, color and icon, a
  restored group opens its new tabs in it, and the backup is restored
- **THEN** a container with that name, color and icon is created, and the group names it

### Requirement: The clearing of the add-on keeps the temporary containers temporary

A temporary container is told by its name: the title of the setting and its number. The clearing of the add-on brings
the setting back to the title of a new install, so it SHALL first rename the temporary containers there are by that
title: after the add-on starts anew they are temporary ones still. A restore with the clearing clears the same way, and
then names them by the title of the backup, when the backup has one.

#### Scenario: The add-on is cleared

- **WHEN** the title of the temporary container is `Tmp`, a tab is open in a temporary container, the add-on is
  cleared in the way of a row of the table, and starts anew
- **THEN** the container is named by the title of the row and its number, and is a temporary one

| The clearing | The title |
| - | - |
| the clearing of the add-on on the options page | of a new install |
| a restore with the clearing of a backup that has no title | of a new install |
| a restore with the clearing of a backup with the title `Bkp` | `Bkp` |

### Requirement: A container that becomes a temporary one leaves the groups

The data names every temporary container by the temporary container alone, never by an id. So when an ordinary
container gets the name of a temporary one, a key of a group or of the default group that names it SHALL lose it, as it
loses a container that is gone, and a saved tab of it is named by the temporary container. A key that names the
temporary container itself stays as it is.

#### Scenario: The container of a group is renamed into a temporary one

- **WHEN** a group opens its new tabs in the container `Work` and catches the tabs of that container, and `Work` gets
  the name of a temporary container
- **THEN** the group in the storage has no container and catches none, and the item of the group in the menu of a tab,
  which named the group as `[Work] Group`, names it as `Group`

#### Scenario: A group that opens its new tabs in a temporary container

- **WHEN** one group opens its new tabs in the container `Work`, another one in a temporary container, and `Work` gets
  the name of a temporary container
- **THEN** the first group has no container, and the second one opens its new tabs in a temporary container as before

#### Scenario: A saved tab of the container

- **WHEN** an archived group holds a tab of the container `Work`, and `Work` gets the name of a temporary container
- **THEN** the tab is in the archive, named by the temporary container

### Requirement: An open tab of a group keeps its container unless the group reopens it

A group may be set to reopen the tabs of other containers in its own, some containers excluded. An open tab in the
container of the group or in a temporary one SHALL stay. An open tab elsewhere, one without a container too, is
reopened in the container of the group only by a group that reopens and does not exclude its container; in any other
group it stays as it is. The group is asked when the tab makes a request and when it is moved into the group.

#### Scenario: An open tab of a group loads an address

- **WHEN** a group opens its new tabs in the container `Work` and is set as a row of the table says, an open tab of
  the group is in the container of the row, and the tab loads an address
- **THEN** the tab is in the container the row names, and where that is the container it was in, it is the same tab

| The group | The tab is in | After the load it is in |
| - | - | - |
| keeps the containers of tabs | no container | no container |
| keeps the containers of tabs | `Bank` | `Bank` |
| reopens the tabs of other containers | no container | `Work` |
| reopens the tabs of other containers | `Bank` | `Work` |
| reopens them, `Bank` excluded | `Bank` | `Bank` |
| reopens them, "no container" excluded | no container | no container |
| reopens the tabs of other containers | `Work` | `Work` |
| reopens the tabs of other containers | a temporary container | that temporary container |

#### Scenario: A group without a container that reopens

- **WHEN** a group has no container and reopens the tabs of other containers, an open tab of the group is in the
  container `Bank`, and the tab loads an address
- **THEN** the tab is reopened without a container

#### Scenario: An open tab is moved into a group

- **WHEN** an open tab without a container is moved into a group that opens its new tabs in the container `Work` and
  is set as a row of the table says
- **THEN** the tab is in the group as the row says

| The group | The tab |
| - | - |
| keeps the containers of tabs | is the same tab, without a container |
| reopens the tabs of other containers | is reopened in `Work` |

### Requirement: A new tab without a container gets the container of the group

A tab is new when the add-on creates it as a new tab of a group, or the browser opens it with no opener, no group in
its session and no page of the web, until it loads one. Any other tab is open: opened by a page, brought back by the
browser, born in a container, on a page of the web or while the add-on starts. A new tab without a container SHALL
get the container of the group at creation or first request, also in a group that keeps the containers of tabs,
unless it excludes "no container".

#### Scenario: A tab the browser opens in the window of a group

- **WHEN** a group that opens its new tabs in the container `Work` and keeps the containers of tabs is loaded in a
  window, the browser opens a tab in that window as a row of the table says, and the tab loads an address
- **THEN** the tab is a tab of the group, in the container the row names

| The browser opens the tab | After the load it is in |
| - | - |
| with no opener, without a container | `Work` |
| from a tab of the group that is without a container | no container |
| from a tab of the group that is in the container `Bank` | `Bank` |
| again after it was closed as a tab of the group without a container | no container |

#### Scenario: A new tab of a group that excludes the tabs without a container

- **WHEN** a group opens its new tabs in the container `Work`, reopens the tabs of other containers and excludes the
  tabs without a container, is loaded in a window, the browser opens a tab without a container and with no opener in
  that window, and the tab loads an address
- **THEN** the tab is a tab of the group, without a container

#### Scenario: A new tab is caught by another group

- **WHEN** the browser opens a tab without a container and with no opener in the window of one group, and the first
  address it loads is caught by a rule of another group, which opens its new tabs in the container `Work` and keeps
  the containers of tabs
- **THEN** the tab is a tab of that group, in `Work`

#### Scenario: The tab of a new window that gets a group

- **WHEN** the add-on is set to create a group for every new window, the default group opens new tabs in the container
  `Work` and keeps the containers of tabs, the user opens a new window, and the tab of the window loads an address of
  the web
- **THEN** the tab is a tab of the new group, in `Work`

#### Scenario: A tab is new until its first load

- **WHEN** the browser opens a tab without a container and with no opener in the window of a group without a
  container, the tab loads an address of the web, the group is then set to open its new tabs in the container `Work`,
  keeping the containers of tabs, and the tab loads another address
- **THEN** the tab is the same tab, without a container

#### Scenario: A new tab shows a page of an add-on first

- **WHEN** a group that opens its new tabs in the container `Work` and keeps the containers of tabs is loaded in a
  window, the browser opens a tab without a container and with no opener in that window, the tab shows a page of
  another add-on, as a new tab does when an add-on replaces the new tab page, and then loads an address of the web
- **THEN** the tab is a tab of the group, in `Work`

#### Scenario: A new tab is moved into a group

- **WHEN** the browser opens a tab without a container and with no opener in a window without a group, the tab is
  moved into a group that opens its new tabs in the container `Work` and keeps the containers of tabs, and then loads
  an address of the web
- **THEN** the move leaves it the same tab, without a container, and after the load it is a tab of the group, in
  `Work`

#### Scenario: A tab that loads an address right at its birth

- **WHEN** no group needs the requests of the tabs, another add-on creates a tab with an address of the web, with no
  opener and without a container, in the window of a group without a container, the tab loads that address, the
  group is then set to open its new tabs in the container `Work`, keeping the containers of tabs, and the tab loads
  another address
- **THEN** the tab is the same tab, without a container

#### Scenario: A tab born unloaded on an address of the web

- **WHEN** a group that opens its new tabs in the container `Work` and keeps the containers of tabs is loaded in a
  window, another add-on creates a tab in that window unloaded, on an address of the web, with no opener and without
  a container, and the tab is activated and loads
- **THEN** the tab is a tab of the group, the same tab, without a container

#### Scenario: A tab created while the add-on starts

- **WHEN** the storage holds a group that opens its new tabs in the container `Work`, keeps the containers of tabs
  and is loaded in a window, the add-on starts, a tab with no opener and without a container is created in that
  window before the start is over, and after the start the tab loads an address of the web
- **THEN** the tab is a tab of the group, the same tab, without a container

### Requirement: A group decides the container of a tab of the web alone

The settings of a group decide the container of a tab whose address is `http` or `https`; a tab in reader mode or one
that shows the source of a page is judged by that page. The add-on sees no other load, so a group can reopen no other
tab. A tab of any other address SHALL stay in its container, when it is open and when it is created from a saved one.
A page of the browser, `about:` but for an empty page, is the exception: saved, it is created without a container.

#### Scenario: A saved tab of another address comes back

- **WHEN** a group opens its new tabs in the container `Work` and reopens the tabs of other containers, the group is
  archived with a tab of the address of a row of the table, saved in the container of the row, and the group is taken
  out of the archive
- **THEN** the tab, or the page the add-on opens in its place, is in the container the row names

| The address | The tab is saved in | It opens in |
| - | - | - |
| `https://example.com/` | `Bank` | `Work` |
| `view-source:https://example.com/` | `Bank` | `Work` |
| `file:///C:/page.html` | `Bank` | `Bank` |
| `data:text/plain,hello` | no container | no container |
| a page of another extension | no container | no container |
| `about:blank` | no container | no container |
| `about:config` | `Bank` | no container |

#### Scenario: An open tab of another address is moved into a group

- **WHEN** an open tab that shows a page of another extension, without a container, is moved into a group that opens
  its new tabs in the container `Work` and reopens the tabs of other containers
- **THEN** the tab is the same tab, without a container

### Requirement: A tab created in a group gets its container by the settings of the group

A tab the add-on creates in a group SHALL get its container by the settings of the group, whoever creates it: a new
tab as "A new tab without a container gets the container of the group" says, a tab that comes with a container of its
own as "An open tab of a group keeps its container unless the group reopens it" says. The one exception is a tab a
sync brings (as in the spec `cloud-sync`, "A tab from the cloud opens in the container the cloud names").

#### Scenario: The tab that stands in for the tabs of a group

- **WHEN** a group that opens its new tabs in the container `Work` is loaded in a window, and its only tab is moved to
  another group
- **THEN** the tab the add-on opens in the window in its place is a tab of the group, in `Work`

#### Scenario: A new tab of a group

- **WHEN** a group opens its new tabs in the container `Work` and keeps the containers of tabs, and the add-on is asked
  for a new tab of the group, no container named
- **THEN** the tab opens in `Work`

#### Scenario: A new tab in a container the user names

- **WHEN** a group opens its new tabs in the container `Work` and is set as a row of the table says, and the add-on is
  asked for a new tab of the group in the container `Bank`
- **THEN** the tab opens in the container the row names

| The group | The tab opens in |
| - | - |
| keeps the containers of tabs | `Bank` |
| reopens the tabs of other containers | `Work` |

#### Scenario: A saved tab without a container comes back

- **WHEN** a group opens its new tabs in the container `Work` and keeps the containers of tabs, a tab of the group is
  without a container, and the tab is saved and created anew in the way of a row of the table
- **THEN** the tab opens without a container

| The way |
| - |
| the group is removed, and the removal is undone |
| the group is archived and taken out of the archive |
| a backup is saved, the tab is closed, and the backup is restored |

#### Scenario: A saved tab comes back into a group that reopens

- **WHEN** a group opens its new tabs in the container `Work` and reopens the tabs of other containers, a tab of the
  group is without a container, the group is removed, and the removal is undone
- **THEN** the tab opens in `Work`

### Requirement: The conflict page opens its address in a temporary container

When another extension keeps opening a tab of a group in its own container, the add-on shows a page that asks where
the address opens. For a group that opens its new tabs in a temporary container the page SHALL load the address in its
own tab, which is open in a temporary one: the browser does not know the temporary container of the data. The page
asks the browser for a container at every check, so it notices one removed while it is open.

#### Scenario: The group opens its new tabs in a temporary container (manual)

- **WHEN** a group opens its new tabs in a temporary container, another extension opens one address of the group in
  its own container twice within 10 seconds, and the user presses the button of the temporary container on the page
  the add-on shows
- **THEN** the address loads in the tab of the page, in the temporary container it was open in, and no error shows

#### Scenario: A container is removed while the page is open (manual)

- **WHEN** the conflict page is open for a group with the container `Work` and a tab of the container `Personal`,
  `Personal` is removed in the settings of the browser, and the user comes back to the page
- **THEN** the page opens the address in `Work` by itself

### Requirement: The conflict page offers only what the settings of the group allow

A tab the conflict page opens in the other container stays there only when the group excludes that container from the
reopening, and a group excludes containers only while it reopens the tabs of other containers. So the page SHALL let
the user open the address in the other container only together with that exclusion, and offer the exclusion only for
a group that reopens the tabs of other containers.

#### Scenario: The choices of the page (manual)

- **WHEN** the conflict page shows for a group of a row of the table
- **THEN** the page has the box of the exclusion and the button of the other container as the row says, and the button
  of the container of the group works unless the box of the exclusion is ticked

| The group | The box of the exclusion | The button of the other container |
| - | - | - |
| reopens the tabs of other containers | is shown | works only while the box is ticked |
| keeps the containers of tabs | is not shown | does not work |

#### Scenario: The address is opened in the other container (manual)

- **WHEN** a group has the container `Work` and reopens the tabs of other containers, the conflict page shows for a
  tab without a container, and the user ticks the box of the exclusion and presses the button of the other container
- **THEN** the address opens in a tab without a container and stays there, and the settings of the group list "no
  container" among the excluded ones

#### Scenario: The option of the group changes while the page is open (manual)

- **WHEN** the conflict page is open for a group that keeps the containers of tabs, the user makes the group reopen the
  tabs of other containers in its settings and comes back to the page, then turns that off again and comes back
- **THEN** after the first return the page shows the box of the exclusion, and after the second one the box is gone
  and the button of the other container does not work

### Requirement: A new look of a container reaches whoever shows it

When a container gets another name, color or icon, and when the title of the temporary container changes, the add-on
SHALL tell of every group that opens its new tabs in that container by the event `updated` of the groups, so that a
plugin gets the container as it is now. An open page of the add-on shows the new look at every tab of the container:
of a group, of an archived group and of no group.

#### Scenario: The container of a group gets another color

- **WHEN** a group opens its new tabs in the container `Work`, and `Work` gets another color
- **THEN** a handler of `Groups.on('updated')` gets the id of the group with the container of the group among the
  changed keys, once

#### Scenario: The title of the temporary container of a group changes

- **WHEN** a group opens its new tabs in a temporary container, and the setting `temporaryContainerTitle` is saved as
  `Tmp`
- **THEN** a handler of `Groups.on('updated')` gets the id of the group with the container of the group among the
  changed keys, once

#### Scenario: The tabs of an open page (manual)

- **WHEN** the manager is open and shows a tab of the container `Work` in a group, one in an archived group and one in
  no group, and `Work` gets another name and color in the settings of the browser
- **THEN** each of the three tabs shows the new name and color of the container

### Requirement: An open dialog of a group follows the containers

The dialog of a group, and of the default group, works on a copy of the group made when it opens and saves the keys the
user changed in it. When a container is removed or becomes a temporary one while the dialog is open, the copy SHALL
lose it as the stored group does: the dialog shows what the storage holds, and a key the user did not change stays out
of the save. A save that names a container that is gone all the same is written without it.

#### Scenario: A save names a container that is gone

- **WHEN** a save of a row of the table names a container that is gone as the container of the group, and that
  container and the container `Work` as the caught ones
- **THEN** the storage holds what the row says

| The save is of | The storage holds |
| - | - |
| a group | the group without a container, catching `Work` alone |
| the default group | the default group with the caught container `Work` alone |

#### Scenario: The container of the default group is removed while its dialog is open (manual)

- **WHEN** the default group opens new tabs in the container `Work`, its dialog is open on the options page, `Work` is
  removed in the settings of the browser, and the user changes the title in the dialog and saves
- **THEN** the dialog shows no container after the removal, the saved default group names none, and a group created
  after that has no container

#### Scenario: A key the user did not change keeps what the group got meanwhile (manual)

- **WHEN** a group opens new tabs in the container `Work`, its dialog is open in the manager, `Work` is removed in the
  settings of the browser, the group gets the container `Shop` in its dialog in the popup, and the user changes the
  title in the dialog of the manager and saves
- **THEN** the group has the new title and opens new tabs in the container `Shop`

### Requirement: The add-on waits for the containers of the browser

A context of the add-on reads the containers of the browser, and the colors and the icons it has for them, when it
loads. When the browser refuses a read, the add-on SHALL ask again for up to 30 seconds and do nothing before the
answer; without one it does not start. What was not read is never taken for a browser without containers: no group
loses a container for it.

#### Scenario: The browser refuses its containers at the start

- **WHEN** the storage holds a group that opens its new tabs in the container `Work` and catches the tabs of that
  container, the add-on starts, and the browser refuses to tell its containers until it is let to
- **THEN** while the browser refuses, the storage is as it was; once it answers the start goes on, and when the start
  is over the group names `Work` in both keys

#### Scenario: The browser does not tell its containers for 30 seconds

- **WHEN** the add-on starts, and the browser refuses to tell its containers at every attempt
- **THEN** the add-on asks every 50 ms for 30 seconds and then does not start: the load of the background fails with
  the last refusal of the browser, the saved errors hold that refusal, and the storage is as it was

#### Scenario: The browser refuses its colors and icons at the start

- **WHEN** the add-on starts, the browser refuses to tell its colors and icons twice and then answers, and a backup
  that describes a container by the icon `robot`, which the browser has not, is restored
- **THEN** the restore passes, and the container is created with the first icon of the browser
