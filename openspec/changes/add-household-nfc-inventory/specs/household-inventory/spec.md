# Spec Delta

## Purpose

Help two household members record what is stored in each drawer, box, or shelf and find it later by searching or tapping an NFC label.

## ADDED Requirements

### Requirement: Private household access

The app SHALL be reachable over HTTPS without requiring home Wi-Fi and SHALL allow only the two provisioned household accounts to read or change the shared inventory. Possession of a link SHALL NOT grant access.

#### Scenario: Either member can use the same inventory remotely

- **WHEN** one member saves a storage spot and the other signs in from a phone on mobile data
- **THEN** the second member can see the saved spot in the same inventory

#### Scenario: A nonmember cannot access inventory data

- **WHEN** a signed-out visitor or a signed-in nonmember attempts to read or change inventory data
- **THEN** the app denies access without returning any storage spot names, locations, or notes

### Requirement: Shared storage notes

The app SHALL let either member create, view, and edit storage spots with a required name, a required human-readable location, and one plain-text contents note that may be empty.

#### Scenario: One member labels a box and the other updates its contents

- **WHEN** one member saves a named box and its location, and the other member updates the contents note
- **THEN** both members see the new note when they next open the box's page

#### Scenario: A required field is missing

- **WHEN** a member tries to save a spot with a blank name or location
- **THEN** the app identifies the missing field and does not save the invalid change

### Requirement: Search without a tag

The app SHALL let members browse all storage spots and search for case-insensitive text matches in the name, location, or note. Each result SHALL display the spot's name and location and link to its detail page.

#### Scenario: A search finds text in a contents note

- **WHEN** a member searches for `HDMI` and a note contains `spare hdmi cables`
- **THEN** the matching spot appears with its name and location, without requiring an NFC scan

#### Scenario: A search finds nothing

- **WHEN** no spot matches the search text
- **THEN** the app displays a no-results message and lets the member change or clear the search

### Requirement: Stable NFC links

The app SHALL provide a copyable HTTPS link to each storage spot for writing as an NFC URL record. The link SHALL identify the spot without embedding its name, location, contents, or credentials and SHALL continue to open the same spot after those fields are edited.

#### Scenario: A member taps a tag after moving or renaming the box

- **WHEN** a signed-in member follows the original NFC link after the spot is moved, renamed, or updated
- **THEN** the browser opens the same spot with its latest details without requiring an NFC tag rewrite

#### Scenario: Sign-in continues to the scanned spot

- **WHEN** a signed-out member follows a valid NFC link and successfully signs in with a household account
- **THEN** the app opens that spot's detail page instead of the inventory home page

#### Scenario: A tag points to an unknown spot

- **WHEN** a signed-in member opens a link for an unknown spot
- **THEN** the app shows that the spot is unavailable and offers a way back to the inventory
