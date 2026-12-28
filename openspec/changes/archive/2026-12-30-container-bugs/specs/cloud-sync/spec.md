# Spec Delta

## ADDED Requirements

### Requirement: The cloud keeps the description of a container

A device SHALL NOT rewrite the description a container has in the cloud. A container the sync took for a description
(as in the spec `containers`, "Foreign data names a container of the browser by its description") is uploaded under
that description, whatever it looks like on the device; a container the cloud does not describe yet is described as the
browser shows it. So a sync passes when the browser has not a color or an icon of the cloud, and the cloud stays as
another device wrote it.

#### Scenario: An icon the browser has not

- **WHEN** the cloud describes the container `Work`, in which a group has a tab, by the icon `robot`, which the browser
  has not, the device has no container `Work`, and a trust-cloud sync runs
- **THEN** the sync passes, the device gets one container `Work` with the first icon of the browser and the tab in it,
  the cloud describes `Work` by the icon `robot`, and the sync uploads nothing

#### Scenario: The sync after the container is created

- **WHEN** a sync has created a container for a description with an icon the browser has not, nothing changes locally
  or in the cloud, and the next trust-cloud sync runs
- **THEN** no container is created, the tab in the container is the same tab, and the sync uploads nothing

#### Scenario: A tab opened in the created container

- **WHEN** a sync has created a container for the description of `Work` with the icon `robot`, which the browser has
  not, a tab is opened in that container in the group, and the next sync runs
- **THEN** the sync uploads, the cloud names both tabs by one container, and describes it by the icon `robot`

#### Scenario: The device has a container of that name and color with another icon

- **WHEN** the device has the container `Work`, orange, with the icon `briefcase`, the cloud describes `Work`, orange,
  by the icon `robot`, which the browser has not, with a tab of a group in it, and a trust-cloud sync runs
- **THEN** the container of the device stays as it is, a container `Work`, orange, with the first icon of the browser is
  created with the tab in it, and the cloud describes `Work` by the icon `robot`

#### Scenario: The device has the container with the first icon

- **WHEN** the device has the container `Work`, orange, with the first icon of the browser, the cloud describes `Work`,
  orange, by the icon `robot`, which the browser has not, with a tab of a group in it, and a trust-cloud sync runs
- **THEN** no container is created, the tab opens in the container of the device, and the cloud describes `Work` by the
  icon `robot`

### Requirement: A sync names the first of the containers of one look

Containers of the device with the same name, color and icon are one container to the cloud. When the data comes back
from the merge, a sync SHALL name the first of them, in the order the add-on read the containers of the browser, as a
restore does. So a group that names the first of such containers keeps it through a sync.

#### Scenario: Two containers of the device look the same

- **WHEN** the device has two containers `Work`, orange, with one icon, a group opens its new tabs in the first of
  them, another device adds a tab of that container to the group in the cloud, and a trust-cloud sync runs
- **THEN** the group opens its new tabs in the first container as before, and the tab is created in it

### Requirement: A tab from the cloud opens in the container the cloud names

A tab a sync creates SHALL open in the container the cloud names it by. The cloud names a tab by the container its
group gives it (as in "The cloud names a tab by the container its group gives it"), so the device that creates the tab
has nothing to decide. A gist written before that may name a tab as it stood: a group that reopens the tabs of other
containers takes such a tab at its next request, as it takes any open tab.

#### Scenario: A tab of the cloud without a container, in a group with a container

- **WHEN** the cloud holds a tab without a container in a group that opens its new tabs in the container `Work` and
  keeps the containers of tabs, a trust-cloud sync runs, and then one more sync
- **THEN** the tab is created without a container, the second sync uploads nothing, and the tab is the same tab

#### Scenario: A group the cloud takes out of the archive

- **WHEN** a group opens its new tabs in the container `Work` and reopens the tabs of other containers, the device
  holds it archived with a tab saved without a container, the cloud holds the group out of the archive with that tab
  named by `Work`, and a trust-cloud sync runs
- **THEN** the group has one tab of that address, created in `Work`

### Requirement: The new tab page has one address in the cloud

A new tab shows the page of its browser: the home page, `about:home`, the new tab page, `about:newtab`, or the page
an add-on puts in its place. A device SHALL upload such a tab as `about:newtab`, and take a tab of the cloud named so
for any such tab of its own; with none, it opens a new tab. A tab on `about:blank` is no such tab: it is uploaded,
paired and created as `about:blank`.

#### Scenario: The address a tab goes up under

- **WHEN** a group holds a tab that shows the page of a row of the table, and a sync uploads the group
- **THEN** the cloud names the tab by the address of the row

| The tab shows | The cloud names it |
| - | - |
| the page a new window opens with, `about:home` | `about:newtab` |
| the new tab page, `about:newtab` | `about:newtab` |
| `about:blank` | `about:blank` |

#### Scenario: The cloud names the tab of a new window as another device created it

- **WHEN** a group holds the tab its window opened with, `about:home`, which is the active tab, and one more tab, the
  cloud names the first of them `about:newtab`, and a trust-cloud sync runs
- **THEN** no tab is created, the tabs of the group are the same tabs, and the sync uploads nothing

#### Scenario: A new tab from the cloud

- **WHEN** the cloud holds a tab named `about:newtab` in a group, the device holds no new tab in it, a trust-cloud
  sync runs, and then one more sync
- **THEN** the first sync creates one tab, which shows the new tab page, the second sync uploads nothing, and the
  tab is the same tab

#### Scenario: A blank tab is no new tab

- **WHEN** a group holds the tab its window opened with, `about:home`, which is the active tab, the cloud names it
  `about:newtab` and holds one more tab, `about:blank`, and a trust-cloud sync runs
- **THEN** a tab on `about:blank` is created, and the tab the window opened with is the same tab

#### Scenario: An add-on replaces the new tab page of the device (manual)

- **WHEN** an add-on replaces the new tab page of the device, the add-on is set as a row of the table says, the cloud
  holds a tab named `about:newtab` in a group, a sync creates it, and one more sync runs
- **THEN** the created tab shows the page of that add-on, the second sync uploads nothing, and the cloud names the
  tab `about:newtab` still

| The permission `browserSettings` |
| - |
| is granted |
| is not granted |

### Requirement: The cloud names a tab by the container its group gives it

A group that reopens the tabs of other containers moves a tab into its container at the tab's next request, on each
device at its own time. So a device SHALL upload a tab under the container its group gives it (as in the spec
`containers`), not the one it stands in, and a sync takes a tab of the cloud and a local tab of one address for one tab
when the group gives both one container. No tab is created or closed for such a pair, and tabs of one address are
paired in their order.

#### Scenario: A tab the group has not reopened yet goes up under the container of the group

- **WHEN** a group opens its new tabs in the container `Work` and reopens the tabs of other containers, the device
  holds an open tab of it in the container of a row of the table, a sync uploads the group, and then one more sync runs
- **THEN** the cloud names the tab by `Work`, the tab of the device is the same tab, in the container it was in, and
  the second sync uploads nothing

| The tab is in |
| - |
| no container |
| the container `Bank` |

#### Scenario: A tab the group does not decide for goes up under its own container

- **WHEN** a group opens its new tabs in the container `Work` and reopens the tabs of other containers, the device
  holds an open tab of it that shows a page of another extension, in the container of a row of the table, and a sync
  uploads the group
- **THEN** the cloud names the tab by the container the row names

| The tab is in | The cloud names it by |
| - | - |
| no container | no container |
| the container `Bank` | the container `Bank` |

#### Scenario: The cloud names a tab the device has not reopened yet

- **WHEN** a group opens its new tabs in the container `Work` and reopens the tabs of other containers, the device
  holds a tab of it without a container, not used since the last sync, the cloud names that tab by `Work`, and a
  trust-cloud sync runs
- **THEN** the tab of the device is the same tab, without a container, no tab is created, and the sync uploads nothing

#### Scenario: A cloud that names a tab as it stood

- **WHEN** a group opens its new tabs in the container `Work` and reopens the tabs of other containers, the cloud names
  a tab of it by the container of a row of the table, the device holds that tab in `Work`, and a sync that trusts the
  side of the row runs
- **THEN** the device has that one tab, in `Work`, and the cloud is as the row says

| The cloud names the tab by | The sync trusts | The cloud after the sync |
| - | - | - |
| no container | the cloud | is not uploaded |
| no container | the local data | names the tab by `Work` |
| the container `Bank` | the cloud | is not uploaded |
| the container `Bank` | the local data | names the tab by `Work` |

#### Scenario: One address in the container of the group and outside it

- **WHEN** a group opens its new tabs in the container `Work` and reopens the tabs of other containers, the device
  holds two tabs of one address in it, the first without a container and the second in `Work`, neither used since the
  last sync, the cloud holds one tab of that address, named by `Work`, and a trust-cloud sync runs
- **THEN** the second tab is closed, and the first is the same tab, without a container

#### Scenario: Two tabs of one address keep their openers

- **WHEN** a group opens its new tabs in the container `Work` and reopens the tabs of other containers, the device
  holds in it a tab in `Work`, a tab of another address without a container that the first one opened, and a tab of
  that address in `Work` with no opener, a sync uploads the group, and then one more sync runs
- **THEN** the second sync uploads nothing, and the tab with no opener has none

#### Scenario: A container the group excludes

- **WHEN** a group opens its new tabs in the container `Work`, reopens the tabs of other containers and excludes the
  tabs without a container, the device holds a tab of it without a container, the cloud holds that tab and a tab of
  the same address in `Work`, and a trust-cloud sync runs
- **THEN** a tab is created in `Work`, and the tab without a container is the same tab

#### Scenario: A group that keeps the containers of tabs

- **WHEN** a group opens its new tabs in the container `Work` and keeps the containers of tabs, the device holds a tab
  of it in `Work`, not used since the last sync, the cloud names a tab of that address by no container, and a
  trust-cloud sync runs
- **THEN** a tab without a container is created, and the tab in `Work` is closed
