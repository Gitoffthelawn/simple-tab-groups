# Spec Delta

## ADDED Requirements

### Requirement: The containers take the colors and the icons the browser tells

`contextualIdentities.getSupportedColors` and `getSupportedIcons` SHALL tell the colors and the icons a container of
the profile can have. `contextualIdentities.create` takes each of them and refuses any other name, but for the two
former names of colors, which the browser still takes (`BEHAVIOR-CREATE-TABS.md` §74).

#### Scenario: Each color and icon the browser tells

- **WHEN** the background calls `browser.contextualIdentities.create` once with each color of `getSupportedColors()`
  and once with each icon of `getSupportedIcons()`
- **THEN** every call resolves with a container of that color and its `colorCode`, or of that icon and its `iconUrl`

#### Scenario: A color or an icon the browser does not tell

- **WHEN** the background calls `browser.contextualIdentities.create` with the color or the icon of a row of the table
- **THEN** the promise is rejected with the message of the row, and the profile gets no container

| The call has | The message |
| - | - |
| the color `no-such-color` | `Invalid color name no-such-color for container` |
| the icon `no-such-icon` | `Invalid icon no-such-icon for container` |

#### Scenario: A former name of a color

- **WHEN** the background calls `browser.contextualIdentities.create` with a former name of a row of the table
- **THEN** the call resolves with a container of the current name of the row, and `getSupportedColors()` does not tell
  the former one

| The former name | The current name |
| - | - |
| `toolbar` | `gray` |
| `turquoise` | `cyan` |

### Requirement: The settings of the browser follow its preferences

Every setting of `browser.browserSettings`, those of `colorManagement` included, SHALL answer `get`, `set`, `clear`
and `onChange` as the sources of Firefox make it of its preferences (`ext-browserSettings.js`,
`ExtensionPreferencesManager.sys.mjs`). The add-on holds a setting it set, `controlled_by_this_extension`, until
`clear` or the loss of the permission. `launch(t, {browserSettings})` gives the values that differ from those of a new
profile.

#### Scenario: A setting of a new profile

- **WHEN** a profile is launched with the permission `browserSettings` on the system of a column of the table, and the
  background calls `get({})` of the setting of a row
- **THEN** the answer has the value of that cell and the `levelOfControl` of the row

| The setting | `win` | `mac` | `linux` | `levelOfControl` |
| - | - | - | - | - |
| `allowPopupsForUserEvents` | `true` | `true` | `true` | `controllable_by_this_extension` |
| `cacheEnabled` | `true` | `true` | `true` | `controllable_by_this_extension` |
| `closeTabsByDoubleClick` | `false` | `false` | `false` | `controllable_by_this_extension` |
| `colorManagement.mode` | `tagged_only` | `tagged_only` | `tagged_only` | `controllable_by_this_extension` |
| `colorManagement.useNativeSRGB` | `false` | `true` | `false` | `controllable_by_this_extension` |
| `colorManagement.useWebRenderCompositor` | `true` | `true` | `true` | `controllable_by_this_extension` |
| `contextMenuShowEvent` | `mouseup` | `mousedown` | `mousedown` | `controllable_by_this_extension` |
| `ftpProtocolEnabled` | `false` | `false` | `false` | `not_controllable` |
| `homepageOverride` | `about:home` | `about:home` | `about:home` | `not_controllable` |
| `imageAnimationBehavior` | `normal` | `normal` | `normal` | `controllable_by_this_extension` |
| `newTabPageOverride` | `about:newtab` | `about:newtab` | `about:newtab` | `not_controllable` |
| `newTabPosition` | `relatedAfterCurrent` | `relatedAfterCurrent` | `relatedAfterCurrent` | `controllable_by_this_extension` |
| `openBookmarksInNewTabs` | `false` | `false` | `false` | `controllable_by_this_extension` |
| `openSearchResultsInNewTabs` | `false` | `false` | `false` | `controllable_by_this_extension` |
| `openUrlbarResultsInNewTabs` | `false` | `false` | `false` | `controllable_by_this_extension` |
| `overrideContentColorScheme` | `auto` | `auto` | `auto` | `controllable_by_this_extension` |
| `overrideDocumentColors` | `high-contrast-only` | `never` | `never` | `controllable_by_this_extension` |
| `useDocumentFonts` | `true` | `true` | `true` | `controllable_by_this_extension` |
| `verticalTabs` | `false` | `false` | `false` | `controllable_by_this_extension` |
| `webNotificationsDisabled` | `false` | `false` | `false` | `controllable_by_this_extension` |
| `zoomFullPage` | `true` | `true` | `true` | `controllable_by_this_extension` |
| `zoomSiteSpecific` | `true` | `true` | `true` | `controllable_by_this_extension` |

#### Scenario: A value the add-on sets

- **WHEN** the background listens to `onChange` of the setting of a row, calls its `set({value})` with the value of the
  row, then `clear({})`
- **THEN** both calls resolve with `true`; between them `get({})` tells the value of the last column with
  `controlled_by_this_extension`, after `clear` it answers as before `set`; the listener gets these two answers, one
  for each call

| The setting | The value it is set to | The value it tells |
| - | - | - |
| `allowPopupsForUserEvents` | `false` | `false` |
| `cacheEnabled` | `false` | `false` |
| `closeTabsByDoubleClick` | `true` | `true` |
| `colorManagement.mode` | `full` | `full` |
| `colorManagement.useNativeSRGB` | `true` | `true` |
| `colorManagement.useWebRenderCompositor` | `false` | `false` |
| `contextMenuShowEvent` | `mouseup` | `mouseup` |
| `imageAnimationBehavior` | `once` | `once` |
| `imageAnimationBehavior`, another string | `twice` | `twice` |
| `newTabPosition` | `afterCurrent` | `afterCurrent` |
| `newTabPosition`, another value | `first` | `atEnd` |
| `openBookmarksInNewTabs` | `true` | `true` |
| `openSearchResultsInNewTabs` | `true` | `true` |
| `openUrlbarResultsInNewTabs` | `true` | `true` |
| `overrideContentColorScheme` | `dark` | `dark` |
| `overrideContentColorScheme`, a former name | `system` | `auto` |
| `overrideDocumentColors` | `always` | `always` |
| `useDocumentFonts` | `false` | `false` |
| `verticalTabs` | `true` | `true` |
| `webNotificationsDisabled` | `true` | `true` |
| `webNotificationsDisabled`, another value | the string `yes` | `true` |
| `zoomFullPage` | `false` | `false` |
| `zoomSiteSpecific` | `false` | `false` |

#### Scenario: A value a setting refuses

- **WHEN** the background calls `set({value})` of the setting of a row with the value of the row
- **THEN** the promise is rejected with the message `<value> is not a valid value for <setting>.`, `get({})` answers as
  before the call, and `onChange` is not told

| The setting | The value |
| - | - |
| `contextMenuShowEvent` | the string `click` |
| `overrideContentColorScheme` | the string `blue` |
| `overrideDocumentColors` | the string `sometimes` |
| `useDocumentFonts` | the number `1` |
| `verticalTabs` | the string `yes` |
| `zoomFullPage` | the string `yes` |
| `zoomSiteSpecific` | `null` |

#### Scenario: A value the browser fails over

- **WHEN** the background calls `set({value})` of the setting of a row with the value of the row, which its preference
  cannot hold
- **THEN** the promise is rejected with the message `An unexpected error occurred`, and `onChange` is not told; `get({})`
  tells the value from before the call, now with `controlled_by_this_extension`

| The setting | The value |
| - | - |
| `cacheEnabled` | the string `no` |
| `colorManagement.mode` | the string `half` |
| `imageAnimationBehavior` | the number `5` |

#### Scenario: A read-only setting

- **WHEN** the background calls `set({value})` of the setting of a row with the value of the row, then `clear({})`
- **THEN** both calls resolve with `false`, `get({})` answers as before them, and `onChange` is not told

| The setting | The value |
| - | - |
| `ftpProtocolEnabled` | `true` |
| `homepageOverride` | `https://example.com/` |
| `newTabPageOverride` | `https://example.com/` |

#### Scenario: The context menu on Windows

- **WHEN** the profile is on Windows, and the background calls
  `browser.browserSettings.contextMenuShowEvent.set({value: 'mousedown'})`
- **THEN** the call resolves with `false`, `get({})` tells `mouseup` with `controllable_by_this_extension`, and
  `onChange` is not told

#### Scenario: A scope the browser does not have

- **WHEN** the background calls `set({value, scope: 'incognito_persistent'})` of the setting of a row, then
  `clear({scope: 'incognito_persistent'})`
- **THEN** `set` ends as the row says, and `clear` is rejected with the message
  `Firefox does not support the incognito_persistent settings scope.`

| The setting | The value | `set` |
| - | - | - |
| `cacheEnabled` | `false` | is rejected with the same message |
| `newTabPageOverride` | `https://example.com/` | is rejected with the same message |
| `verticalTabs` | `true` | is rejected with the same message |
| `contextMenuShowEvent` | `mouseup` | sets the value |
| `overrideContentColorScheme` | `dark` | sets the value |
| `overrideDocumentColors` | `always` | sets the value |
| `useDocumentFonts` | `false` | sets the value |
| `zoomFullPage` | `false` | sets the value |
| `zoomSiteSpecific` | `false` | sets the value |

#### Scenario: A setting the add-on holds when it loses the permission

- **WHEN** the profile is launched with `browserSettings: {webNotificationsDisabled: true}`, the background sets
  `webNotificationsDisabled` to `false`, and the user takes the permission `browserSettings` back and grants it again
- **THEN** `get({})` of the setting tells `true` with `controllable_by_this_extension`

#### Scenario: A setting given at launch

- **WHEN** the profile is launched with
  `browserSettings: {'colorManagement.mode': 'off', homepageOverride: 'https://example.com/', cacheEnabled: false}`
- **THEN** `get({})` of each of the three tells the value given, with the `levelOfControl` of a new profile

#### Scenario: A setting launch does not take

- **WHEN** the test launches a profile on Windows with the `browserSettings` of a row
- **THEN** the call throws an error with the text of the row

| `browserSettings` | The error has |
| - | - |
| `{noSuchSetting: true}` | `Invalid value of "browserSettings"` |
| `{cacheEnabled: 'yes'}` | `Invalid value of "browserSettings"` |
| `{newTabPageOverride: 'https://example.com/'}` | `Invalid value of "browserSettings"` |
| `{contextMenuShowEvent: 'mousedown'}` | `contextMenuShowEvent of the browser is never mousedown on win` |

### Requirement: A tab created without an index lands by what the strip shows

`tabs.create` without an index and without an opener SHALL place the tab as the sources of Firefox do
(`Tabbrowser.sys.mjs`). Under `newTabPosition` `afterCurrent` it lands before the next visible tab or native group
after the active tab, a pinned tab among the pinned ones and any other after them; under the two other values at the
end of the pinned tabs or of the strip. In a strip below `*` is the active tab, `(p)` a pinned one, `(h)` a hidden one.

#### Scenario: A pinned tab while the active tab is pinned

- **WHEN** the window holds `q*(p)`, `r(p)`, `a` under the `newTabPosition` of a row, and the background creates the tab
  `new` with `{pinned: true, active: false}`
- **THEN** the order of the window is the one of the row, and the answer tells the index the tab has there

| `newTabPosition` | The strip after it |
| - | - |
| `atEnd` | `q*(p)`, `r(p)`, `new(p)`, `a` |
| `relatedAfterCurrent` | `q*(p)`, `r(p)`, `new(p)`, `a` |
| `afterCurrent` | `q*(p)`, `new(p)`, `r(p)`, `a` |

#### Scenario: A tab under `afterCurrent`

- **WHEN** the window holds the strip of a row, whose tabs `g…` are one native group, and the background creates the tab
  `new` with `{active: false}`
- **THEN** the order of the window is the one of the row; the tab is in the group where the active tab is a tab of it,
  and in none otherwise

| The active tab | The strip | The strip after it |
| - | - | - |
| the first pinned tab | `q*(p)`, `r(p)`, `a` | `q*(p)`, `r(p)`, `new`, `a` |
| the last pinned tab, a hidden tab after it | `q*(p)`, `h(h)`, `a` | `q*(p)`, `h(h)`, `new`, `a` |
| a tab with a hidden tab after it | `a*`, `h(h)`, `b` | `a*`, `h(h)`, `new`, `b` |
| a tab before a group whose first tab is hidden | `a*`, `g1(h)`, `g2` | `a*`, `new`, `g1(h)`, `g2` |
| a tab of a group, a hidden tab of the group after it | `g1*`, `g2(h)`, `g3`, `b` | `g1*`, `g2(h)`, `new`, `g3`, `b` |
| a tab of a group with hidden tabs alone after it | `g1*`, `g2(h)`, `h(h)` | `g1*`, `g2(h)`, `new`, `h(h)` |

#### Scenario: A pinned tab while the active tab is in a native group

- **WHEN** the window holds `q(p)`, `g*`, `a` under `afterCurrent`, the tab `g` is in a native group, and the background
  calls `browser.tabs.create({pinned: true, active: false})`
- **THEN** the call throws `NotModeledError` at the moment of the call, and the strip does not change: the browser puts
  that tab into the group, and a pinned tab in a group is not modeled

### Requirement: The cookie stores are named as the browser of the profile names them

The stub SHALL name the cookie stores as the browser of `launch` does (`BEHAVIOR-CREATE-TABS.md` §73): a profile of
IceCat, name `IceCat` and vendor `GNU`, has `icecat-default` and `icecat-container-N`, any other one `firefox-default`
and `firefox-container-N`. Whatever tells or takes a store goes by these names, and the default store under the name
of the other browser is refused. `profile.cookieStore(name)` tells a test the names.

#### Scenario: A tab without a `cookieStoreId`

- **WHEN** a profile is launched as the browser of a row, and the background calls `browser.tabs.create({})` and
  `browser.windows.create()`
- **THEN** the store of the row is told by both answers, by `tabs.get`, by `tabs.onCreated` of both tabs, by
  `tabs.query({})` for the tab of `launch` too, and `cookies.getAllCookieStores()` lists that one store with the three
  tabs

| The browser | The default store |
| - | - |
| Firefox | `firefox-default` |
| IceCat | `icecat-default` |
| a browser without names of its own | `firefox-default` |

#### Scenario: The containers of the profile

- **WHEN** a profile is launched as the browser of a row with one container, and the background creates one more
  container, a tab in it, renames that container and removes it
- **THEN** the ids of the two containers are the prefix of the row with `6` and with `7`; the tab, its cookie store and
  `contextualIdentities.onCreated`, `onUpdated` and `onRemoved` tell the second one; after the removal
  `tabs.create` in it is rejected with `No cookie store exists with ID <the id>`

| The browser | The prefix |
| - | - |
| Firefox | `firefox-container-` |
| IceCat | `icecat-container-` |
| a browser without names of its own | `firefox-container-` |

#### Scenario: The default store asked for by its name

- **WHEN** a profile is launched as the browser of a row, and the background calls `browser.tabs.create` with the
  `cookieStoreId` of the row
- **THEN** the tab is in that store

| The browser | `cookieStoreId` |
| - | - |
| Firefox | `firefox-default` |
| IceCat | `icecat-default` |
| a browser without names of its own | `firefox-default` |

#### Scenario: The default store by the name another browser gives it

- **WHEN** the background calls `browser.tabs.create` and `browser.windows.create` with the `cookieStoreId` of a row,
  in a profile of the browser of the row
- **THEN** both calls are rejected with the message `Illegal cookieStoreId: <the id>`, and no tab appears

| The call |
| - |
| `icecat-default` in Firefox |
| `firefox-default` in IceCat |

#### Scenario: A container by the name another browser gives it

- **WHEN** a profile of the browser of a row has one container, and the background calls `browser.tabs.create` and
  `browser.contextualIdentities.get` with the id of the row
- **THEN** `tabs.create` throws `NotModeledError`, no fact tells what the browser answers, and
  `contextualIdentities.get` is rejected with `Invalid contextual identity: <the id>`

| The call |
| - |
| `icecat-container-6` in Firefox |
| `firefox-container-6` in IceCat |

#### Scenario: The store of a tab of launch

- **WHEN** the test launches a profile as the browser of a row with one container and a tab of `windows` in a store
- **THEN** the default store and the container of that browser are taken, and the tabs are in them; the two names of
  the other browser and a container the profile has not make `launch` throw
  `launch: windows: "<the id>" is not a container of the profile`

| The browser | The stores launch takes |
| - | - |
| Firefox | `firefox-default`, `firefox-container-6` |
| IceCat | `icecat-default`, `icecat-container-6` |

#### Scenario: A page of the add-on in a container of IceCat

- **WHEN** a profile of IceCat has a page of the add-on in a tab of the default store and one in a tab of
  `icecat-container-6`, and the background writes into `localStorage` and posts a message of a `BroadcastChannel`
- **THEN** the first page shares both with the background and gets it from `runtime.getBackgroundPage()`, the second
  has a `localStorage` and a channel of its own and gets `null`; `profile.snapshot()` names the stores of the tabs, the
  container and the `localStorage` of the container by the names of IceCat

#### Scenario: A request and a download in IceCat

- **WHEN** in a profile of IceCat a tab without a `cookieStoreId` and a tab of `icecat-container-6` load a page of the
  web, and the background starts a download
- **THEN** `webRequest.onBeforeRequest` tells `icecat-default`, then `icecat-container-6`, and the download tells
  `icecat-default`

#### Scenario: The tabs that come back in IceCat

- **WHEN** in a profile of IceCat a tab of `icecat-container-6` is closed and restored, a window with a tab of the
  default store and one of that container is closed and restored, and the browser restarts
- **THEN** every tab has the store it had, by the names of IceCat, after each restore and after the restart

#### Scenario: A test asks for the name of a store

- **WHEN** a profile is launched as the browser of a row with the containers `Work` and `Home`, and the test calls
  `profile.cookieStore()`, `profile.cookieStore('Work')` and `profile.cookieStore('Home')`
- **THEN** the answers are the default store of the row and its prefix with `6` and with `7`, and `'Home'` gives the
  same id after the add-on renamed that container

| The browser | The default store | The prefix |
| - | - | - |
| Firefox | `firefox-default` | `firefox-container-` |
| IceCat | `icecat-default` | `icecat-container-` |
| a browser without names of its own | `firefox-default` | `firefox-container-` |

#### Scenario: A test asks for a container launch did not name, or named twice

- **WHEN** a profile is launched with two containers named `Work`, and the test calls `profile.cookieStore('Home')` and
  `profile.cookieStore('Work')`
- **THEN** the first call throws `profile.cookieStore("Home"): launch named no such container`, the second one
  `profile.cookieStore("Work"): launch named several such containers`

## MODIFIED Requirements

### Requirement: A wrong use of the stub breaks at once
🔒

A mistake of the author of a test SHALL break the test at once and name the cause: an unknown key of `launch`, a
name of a method that `browser` does not have, an action on a closed context, a second model for the same name in
one profile. Each tool of the stub checks the form of its arguments when it is called, before it changes anything.

#### Scenario: An unknown option of launch
🔒

- **WHEN** the test calls `launch(t, {storages: {}})`
- **THEN** the call throws an error with the name of the key `storages`

#### Scenario: An import into a closed context
🔒

- **WHEN** the test closed the page and calls `page.import('/js/storage.js')`
- **THEN** the call throws an error: the context is closed

#### Scenario: A tool called with arguments of a wrong form

- **WHEN** the test makes one of the calls of the table below
- **THEN** the call throws at once an error with the name of the tool and of its argument, and
  `profile.snapshot()` after it equals `profile.snapshot()` before it

| Tool | A call of a wrong form |
| - | - |
| `launch(t, options)` | `launch(t, 5)` |
| `profile.addon.open(path, options)` | `profile.addon.open(5)` |
| `profile.addon.contentScript(tabId)` | `profile.addon.contentScript('1')` |
| `context.import(specifier)` | `page.import('js/page.js')` |
| `profile.wait(duration)` | `profile.wait({weeks: 1})` |
| `profile.calls(name)` | `profile.calls('storage.local.sett')` |
| `profile.fail(name, error, options)` | `profile.fail('tabs.onZoomChange', new Error('boom'))` |
| `profile.handle(name, model)` | `profile.handle('tabs.setZoom', 5)` |
| `profile.latency(name, ms)` | `profile.latency('tabs.getZoom', 1.5)` |
| `profile.network(url, handler)` | `profile.network('example', () => {})` |
| `profile.host(name, handler)` | `profile.host('sample_host', 'handler')` |
| `profile.tab(name)` | `profile.tab(5)` |
| `profile.tabGroup(name)` | `profile.tabGroup(5)` |
| `profile.cookieStore(name)` | `profile.cookieStore(5)` |
| `profile.extension(id)` | `profile.extension(5)` |
| `profile.extension(id).sendMessage(message)` | `profile.extension(id).sendMessage()` |
| `profile.extension(id).onMessage(handler)` | `profile.extension(id).onMessage('handler')` |
| `profile.user.click(context, handler)` | `profile.user.click(null, () => {})` |
| `profile.user.answerPermissionRequest(isAllowed)` | `profile.user.answerPermissionRequest('yes')` |
| `profile.user.grantPermission(permission)` | `profile.user.grantPermission(5)` |
| `profile.user.revokePermission(permission)` | `profile.user.revokePermission(5)` |
| `profile.user.disableExtension(id)` | `profile.user.disableExtension(5)` |
| `profile.user.enableExtension(id)` | `profile.user.enableExtension(5)` |
| `profile.user.removeExtension(id)` | `profile.user.removeExtension(5)` |
| `profile.user.installExtension(info)` | `profile.user.installExtension('id')` |
| `profile.user.clickNotification(id)` | `profile.user.clickNotification(5)` |
| `profile.user.closeNotification(id)` | `profile.user.closeNotification(5)` |
| `profile.user.pressCommand(name)` | `profile.user.pressCommand(5)` |
| `profile.user.clickMenu(id, info, contexts, tabId)` | `profile.user.clickMenu('item', {}, 'tab')` |
| `profile.user.closeTab(tabId)` | `profile.user.closeTab('1')` |
| `profile.user.moveTab(tabId, index)` | `profile.user.moveTab(1, '2')` |
| `profile.user.detachTab(tabId)` | `profile.user.detachTab('1')` |
| `profile.user.collapseGroup(groupId)` | `profile.user.collapseGroup('1')` |
| `profile.user.expandGroup(groupId)` | `profile.user.expandGroup('1')` |
| `profile.user.recolorGroup(groupId, color)` | `profile.user.recolorGroup(1, 5)` |
| `profile.user.renameGroup(groupId, title)` | `profile.user.renameGroup(1, 5)` |
| `profile.user.moveGroup(groupId, index)` | `profile.user.moveGroup(1, '2')` |
| `profile.user.moveGroupToNewWindow(groupId)` | `profile.user.moveGroupToNewWindow('1')` |
| `profile.user.ungroupTabs(groupId)` | `profile.user.ungroupTabs('1')` |
| `profile.user.deleteGroup(groupId)` | `profile.user.deleteGroup('1')` |
| `profile.user.answerSaveAs(isSaved)` | `profile.user.answerSaveAs('yes')` |

#### Scenario: A handler of the test that waits for the clock
🔒

- **WHEN** the test called `profile.network('https://api.example.com/', handler)`, and `handler` calls
  `profile.wait(500)` while it answers a `fetch` of the background
- **THEN** the promise of `profile.wait` is rejected at once with an error that says a handler of the test waits for
  the clock, and the end of the test fails with this error
