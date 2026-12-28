# Spec Delta

## ADDED Requirements

### Requirement: A restore takes a container of another version of the browser

A restore SHALL pass when the backup describes a container by a color or an icon the browser does not have. The
container of the profile is taken or created as for any description (as in the spec `containers`, "Foreign data names a
container of the browser by its description"), so a backup restored again finds the container the first restore has
created.

#### Scenario: A restore with the clearing

- **WHEN** a backup describes a container by the icon `robot`, which the browser has not, its group opens new tabs in
  that container, and it is restored with the clearing
- **THEN** the storage holds the whole data with the group, and the group names the created container by its id in this
  profile

#### Scenario: The same backup is restored twice

- **WHEN** a backup describes a container by the icon `robot`, which the browser has not, a group of it opens new tabs
  in that container, and the backup is restored twice without the clearing
- **THEN** the profile has one container of that name, and both restored groups name it

#### Scenario: A backup of two such containers is restored twice

- **WHEN** a backup describes two containers `Work`, orange, by the icons `robot` and `alien`, which the browser has
  not, a group of it opens new tabs in each, the profile has a container `Work`, orange, with the icon `gift`, and the
  backup is restored twice without the clearing
- **THEN** the first restore creates two containers, the second one creates none, and the groups of the second restore
  name the containers the groups of the first one name

### Requirement: A restore does not take a container by its id

The id of a container has a meaning only in the profile that gave it: in another profile the same id is another
container. A container the backup describes SHALL be looked for by its name, color and icon alone (as in "A restore
makes the containers the restored data names"), whatever container has its id in this profile, one the restore itself
has just created included. The container that has the id stays as it is.

#### Scenario: The id is of another container of the profile

- **WHEN** a backup describes the container `Work`, orange, a group of it opens new tabs in that container and a pinned
  tab is in it, the profile has under the same id the container of a row of the table and no other one, and the backup
  is restored without the clearing
- **THEN** the container `Work`, orange, is created, the group and the pinned tab are in it, and the container of the
  row is in the profile as it was

| The profile has under this id |
| - |
| the container `Personal` |
| a temporary container |
| the container `Work`, red |

#### Scenario: The ids of two containers are the other way round

- **WHEN** the profile has the containers `Work` and `Personal`, a backup describes the same two, each under the id the
  other one has in the profile, a group of it opens new tabs in each, and it is restored
- **THEN** no container is created, and each group names its container by the id it has in this profile

#### Scenario: The restore creates a container under the id of the next one

- **WHEN** a backup describes the containers `Work` and `Shop`, a group of it opens new tabs in each, the profile has
  neither of them, the first one is created under the id the backup gives the second one, and the restore goes on
- **THEN** both containers are created, and each group names its own one

#### Scenario: The default group of the profile names a container by an id of the backup

- **WHEN** the default group of the profile opens new tabs in the container `Personal`, a backup describes the
  container `Work` under the id `Personal` has in the profile, its default group names no container, and its settings
  are restored without its groups and without the clearing
- **THEN** the default group opens new tabs in `Personal`, and no container is created

#### Scenario: A restored group takes a container from the default group of the profile

- **WHEN** the default group of the profile excludes the container `Personal` from the reopening, a backup of version
  `4.4`, whose groups do not hold the list of the excluded containers, describes the container `Work` under the id
  `Personal` has in the profile, a group of it opens new tabs in `Work`, and it is restored without the clearing
- **THEN** the container `Work` is created, and the restored group opens new tabs in it and excludes `Personal`

### Requirement: A migration gives the colors of containers their current names

The browser has renamed two colors of containers, and a backup of a version before 6 may hold the former names. The
migration of such a backup SHALL replace them by the current ones, so a restore finds the container of the profile by
its color and creates none, and a container it creates keeps its color. Any other color, and a description without
one, stays as it is.

#### Scenario: A container of a former color

- **WHEN** a backup of version `5.3.1` describes a container by the color of a row of the table, a group of it opens
  new tabs in that container, the profile has a container of the same name and icon with the color the row gives, and
  the backup is restored
- **THEN** no container is created, and the restored group names the container of the profile

| The backup holds | The profile has |
| - | - |
| `toolbar` | `gray` |
| `turquoise` | `cyan` |
| `blue` | `blue` |

#### Scenario: A container of a former color the profile has not

- **WHEN** a backup of version `5.3.1` describes a container by the color `turquoise`, a group of it opens new tabs in
  that container, the profile has no such container, and the backup is restored
- **THEN** the container is created with the color `cyan`

#### Scenario: A description without a color

- **WHEN** a backup of version `5.3.1` describes a container without a color, and it is migrated
- **THEN** the migration passes, and the description has no color

### Requirement: A migration describes every container a backup names

A backup of a version before 6 names containers it does not describe: of its pinned tabs, of the default group, of the
exclusions of a group, removed ones. An id means nothing outside its profile, so the migration of a backup file SHALL
describe each such container by its id as the name, the color `gray` and the icon `fingerprint`. A restore takes or
creates it as any described one. The temporary container and no container are not described, and the storage gets no
description.

#### Scenario: A container the backup names and does not describe

- **WHEN** a backup of version `5.3.1` names the container `firefox-container-99` in the place of a row of the table,
  describes no container, and is migrated
- **THEN** the backup describes `firefox-container-99` by the name `firefox-container-99`, the color `gray` and the
  icon `fingerprint`, and no other container

| The place |
| - |
| a tab of a group |
| a pinned tab |
| the container of a group |
| the containers a group catches |
| the containers a group excludes from the reopening |
| the container of the default group |

#### Scenario: A backup that describes some of its containers

- **WHEN** a backup of version `5.3.1` describes the container `Work` its group opens new tabs in, a tab of the group
  names another container the backup does not describe, and it is migrated
- **THEN** the description of `Work` is as it was, and the other container is described by its id

#### Scenario: The temporary container and no container

- **WHEN** a backup of version `5.3.1` has a tab of the temporary container, a pinned tab without a container and a
  group without a container, and it is migrated
- **THEN** the backup describes no container

#### Scenario: The data of the storage

- **WHEN** the storage holds data of version `5.3.1` whose group opens new tabs in a container, and the add-on starts
- **THEN** the storage holds no description of a container

#### Scenario: The profile has another container under the id

- **WHEN** the profile has the container `Personal`, a backup of version `5.3.1` holds a pinned tab and a group that
  excludes a container from the reopening, both by the id `Personal` has in the profile and without a description, and
  it is restored
- **THEN** a container named by that id is created, the pinned tab is in it and the restored group excludes it, and
  `Personal` is as it was

#### Scenario: Tabs of two containers the backup does not describe

- **WHEN** a backup of version `5.3.1` has a group that keeps the containers of its tabs, with one tab of
  `firefox-container-97` and two of `firefox-container-98`, describes neither, and is restored
- **THEN** two containers are created, named by those ids, the first tab is in one and the other two are in the other

### Requirement: A restore takes the open tab a saved tab names

A restore SHALL not create a tab of a restored group that is open already: a tab open in no group, with the same
address in the same container, is taken into the group. The container of each is the one a backup names the tab by:
its own, the temporary container for every temporary one, and for one that is gone the one the settings of the group
give (as in the spec `containers`). So a backup restored in its own profile with the clearing opens no tab twice.

#### Scenario: An open tab of the restored group

- **WHEN** a group has one open tab, in the container of a row of the table, a backup is saved, and it is restored
  with the clearing
- **THEN** the profile has one tab of that address, the one that was open

| The tab is open in |
| - |
| an ordinary container |
| no container |
| a temporary container |
| a container that was removed after the tab was opened |

#### Scenario: The same address is open in another container

- **WHEN** a group has one open tab, in the container `Work`, a backup is saved, the tab is closed, a tab of the same
  address is opened in the container `Personal`, and the backup is restored with the clearing
- **THEN** a tab of that address is created in `Work`, and the tab in `Personal` stays as it is

#### Scenario: A tab the group keeps out of the reopening

- **WHEN** a group reopens tabs in the container `Work` and keeps the tabs without a container out of it, the group
  has an open tab without a container, a backup is saved, and it is restored with the clearing
- **THEN** the profile has one tab of that address, the one that was open, without a container

#### Scenario: One address is open in two groups

- **WHEN** two groups reopen tabs in their containers, `Work` and `Bank`, each has an open tab of one address in its
  container, the tab of `Bank` stands first in the window and the group of `Work` is the first group, a backup is
  saved, and it is restored with the clearing
- **THEN** no tab is created, and each of the two tabs is in the group it was in

### Requirement: A group names only a group there is

A group, and the default group, may name a group the tabs no rule caught are sent to. Whatever writes that key SHALL
drop a group that is not there: a save of a group or of the default group, whose dialog may have been open while the
group was removed, and a restore, for a group that neither the add-on has nor the restore brings. In the default group
the key then leaves the setting.

#### Scenario: A save names a group that is gone

- **WHEN** a save of a row of the table names a group that is gone for such tabs, together with `isSticky: true`
- **THEN** the storage holds what the row says

| The save is of | The storage holds |
| - | - |
| a group | the group with `isSticky: true`, naming no group |
| the default group | the default group with `isSticky: true` alone |

#### Scenario: A save names a group there is

- **WHEN** a group and the default group are saved naming another group of the add-on for such tabs
- **THEN** both name that group

#### Scenario: A restore names a group it does not bring

- **WHEN** a backup holds two groups, its first group and its default group name for such tabs a group that neither the
  backup nor the add-on has, the default group has `isSticky: true`, and the backup is restored without the clearing
- **THEN** the storage holds what the row says

| Of the backup | The storage holds |
| - | - |
| a restored group | the group naming no group |
| the restored default group | the default group with `isSticky: true` alone |

#### Scenario: A restore names a group it brings

- **WHEN** the first group and the default group of a backup name its second group for such tabs, and the backup is
  restored without the clearing
- **THEN** both name the second group

## MODIFIED Requirements

### Requirement: A migration gives a backup file no key it did not hold

The migration of a backup file of an older format SHALL convert what the file holds and add neither a setting nor a
key of a group: one the file holds under no name, an older name included, is absent after it. So a restore writes what
the file held; what it did not hold stays as it is locally, a key a restored group lacks comes from the local default
group, and with the clearing a setting takes its value of the fresh data.

#### Scenario: A setting the backup never held
🔒

- **WHEN** the storage holds `showArchivedGroups: false` and `syncOptionsLocation: 'local'`, and a backup of version
  `5.3.1`, which has neither setting, is restored without the clearing, its settings ticked
- **THEN** the storage holds `showArchivedGroups: false` and `syncOptionsLocation: 'local'`

#### Scenario: A setting the backup held
🔒

- **WHEN** the storage holds `closePopupAfterChangeGroup: true`, and a backup of version `5.3.1` with
  `closePopupAfterChangeGroup: false` is restored without the clearing, its settings ticked
- **THEN** the storage holds `closePopupAfterChangeGroup: false`

#### Scenario: A setting the backup held under an older name
🔒

- **WHEN** a backup of a version of the table below, with the setting of its row, is restored without the clearing,
  its settings ticked
- **THEN** the storage holds what the row says

| Version | The backup holds | The storage holds |
| - | - | - |
| `5.3.1` | `theme: 'dark'` | `colorScheme: 'dark'` |
| `5.0.2` | `defaultGroupIconColor: '#ff0000'` and no `defaultGroupProps` | `defaultGroupProps` with `iconColor: '#ff0000'` |
| `4.7` | `enableDarkTheme: true` | `colorScheme: 'dark'` |

#### Scenario: A group of the backup lacks a key
🔒

- **WHEN** the default group of the add-on has `uploadToCloud: false`, and a backup of version `5.3.1`, whose group
  has no `uploadToCloud`, is restored without the clearing
- **THEN** the restored group has `uploadToCloud: false`

#### Scenario: A backup of an older format with the clearing
🔒

- **WHEN** a backup of version `5.3.1` with `closePopupAfterChangeGroup: false` is restored with the clearing, its
  settings ticked
- **THEN** the storage holds `closePopupAfterChangeGroup: false`, and `showArchivedGroups` and `syncOptionsLocation`
  with their values of the fresh data

### Requirement: A restore makes the containers the restored data names
🔒

A restore SHALL bring into the profile every container the backup describes and the restored groups, their tabs, the
restored pinned tabs or the restored default group name: a container of the profile with the same name, color and icon
is taken, otherwise one is created, and the restored data names it by its id in this profile. A container the backup
describes and nothing restored names is not created.

#### Scenario: A backup describes containers no tab is in
🔒

- **WHEN** a backup describes four containers — the one its group opens new tabs in, one the group catches, the one
  the default group opens new tabs in, and one nothing names — and it is restored
- **THEN** the profile has the first three, the group and the default group name them by their ids in this profile,
  and the fourth is not created

#### Scenario: The settings of a backup are restored without its groups
🔒

- **WHEN** a backup holds no group, its default group opens new tabs in a container the backup describes, and it is
  restored
- **THEN** the container is created, and the default group names it by its id in this profile

#### Scenario: The pinned tabs of a backup are restored alone
🔒

- **WHEN** a backup holds a pinned tab of a container it describes, the profile has no such container, and the pinned
  tabs are restored without the groups and the settings
- **THEN** the container is created, and the pinned tab opens in it

#### Scenario: A pinned tab of a container the profile has by another id
🔒

- **WHEN** a backup holds a pinned tab of a container it describes under an id the profile has not, the profile has a
  container of the same name, color and icon, and the backup is restored
- **THEN** no container is created, and the pinned tab opens in that container of the profile

#### Scenario: A pinned tab of a container the backup does not describe

- **WHEN** a backup of version `5.3.1` holds a pinned tab that names a container the backup does not describe, and it
  is restored
- **THEN** a container named by the id of the backup is created, and the pinned tab opens in it

#### Scenario: The restore dialog with the pinned tabs alone (manual)
🔒

- **WHEN** the user picks a backup with a pinned tab of a container the profile has not, leaves only the pinned tabs
  ticked in the restore dialog, and restores
- **THEN** the pinned tab opens in a container with the name, the color and the icon it had

### Requirement: A restore opens the pinned tabs the profile has not
🔒

A restore SHALL create each pinned tab of the backup the profile has not yet. The profile has it when one of its
pinned tabs shows the same address in the container the tab of the backup would open in; for that the temporary
containers are one container, a container that is gone is a temporary one, and a tab without a container is such
under any name of the default one.

#### Scenario: The same address in another container
🔒

- **WHEN** the profile has the containers `Work` and `Personal` and a pinned tab of an address in `Work`, a backup
  saved in this profile holds pinned tabs of that address in `Work` and in `Personal`, and it is restored
- **THEN** one pinned tab is created, in `Personal`

#### Scenario: A pinned tab the profile has already
🔒

- **WHEN** the profile has a pinned tab without a container and a pinned tab in a temporary container, and a backup
  saved in this profile is restored
- **THEN** no pinned tab is created

#### Scenario: A pinned tab open in a container that is gone
🔒

- **WHEN** the profile has a pinned tab open in a container that was removed, and a backup saved in this profile is
  restored
- **THEN** no pinned tab is created

#### Scenario: A backup that does not describe a container, restored twice

- **WHEN** a backup of version `5.3.1` holds a pinned tab that names a container the backup does not describe, and it
  is restored twice
- **THEN** the profile has one container named by the id of the backup, and one pinned tab of that address, in it

### Requirement: A tab of an archived group outlives its container

A tab of an archived group whose container is gone SHALL stay in the archive, whenever the container was found gone:
it was removed just now, the start found it gone, or the removal of the group is undone. The tab gets its container as
the spec `containers` says of a tab of a container that is gone, and the open pages are told of the group.

#### Scenario: The container is removed while the add-on works
🔒

- **WHEN** an archived group holds a tab of a container and a tab without one, and the container is removed
- **THEN** both tabs are in the archive, the first is named by the temporary container, and a handler of
  `Tabs.on('updated.group')` on an open page gets the id of the group

#### Scenario: The removal of an archived group is undone
🔒

- **WHEN** an archived group with a tab of a container is removed, the container is removed, and the removal of the
  group is undone
- **THEN** the tab is back in the archive, named by the temporary container
