# Spec Delta

## ADDED Requirements

### Requirement: The default group is saved by the keys the user changed

The dialog of the default group SHALL save only the keys the user changed in it. The background lays them over the
default group as it is at that moment, and a key that got the value of a clean group leaves the setting. So what the
default group got while the dialog was open — from a sync, from the removal of a group or of a container — stays, and
two saves that come one after another both hold.

#### Scenario: The default group changed while its dialog was open

- **WHEN** the default group holds a title and `isSticky: true`, its dialog is open, `discardTabsAfterHide: true` is
  written into the default group elsewhere, and the dialog saves another title alone
- **THEN** the default group holds the new title, `isSticky: true` and `discardTabsAfterHide: true`

#### Scenario: A key set back to the value of a clean group

- **WHEN** the default group holds a color of the icon, `isSticky: true` and a catch rule, and the dialog saves the
  color and `isSticky` with the values of a clean group
- **THEN** the default group holds the catch rule alone

#### Scenario: Two saves one after another

- **WHEN** the default group holds nothing, and two saves of it, one of `isSticky: true` and one of
  `discardTabsAfterHide: true`, are asked for at once
- **THEN** the default group holds both keys

#### Scenario: A group the default group names is removed while its dialog is open (manual)

- **WHEN** the default group sends the tabs no rule caught to a group, its dialog is open on the options page, that
  group is removed, and the user changes the title in the dialog and saves
- **THEN** the default group has the new title and names no group for such tabs

#### Scenario: A save without an edit writes nothing (manual)

- **WHEN** the add-on has no access to the bookmarks, the default group holds nothing, and its dialog is opened on the
  options page and saved with no edit
- **THEN** the default group still holds nothing: the export to the bookmarks, shown off for the missing access, is
  not saved as turned off
