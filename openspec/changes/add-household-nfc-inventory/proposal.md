# Proposal

## Why

When storage spots look alike, finding a household item means remembering where it was put or opening several drawers and boxes. A shared, searchable notebook lets both household members find things remotely and check a storage spot on the spot by tapping its NFC tag.

## What Changes

- Add a mobile-friendly web app available over HTTPS from home Wi-Fi or mobile data, with two separate sign-ins for one private household.
- Let either member create, view, and edit storage spots such as drawers, boxes, and shelves. Each spot has a name, a human-readable location, and one plain-text contents note.
- Let members browse their spots and search by name, location, or note text without scanning a tag.
- Provide a stable, copyable HTTPS link for each spot that can be written to a standard NFC tag with a separate NFC-writing app. The link opens the spot and resumes there after sign-in when needed. Renaming, moving, or editing the spot does not require rewriting the tag.
- Keep item-by-item inventory, counts, photos, nested locations, offline access, and in-browser NFC programming out of the first release.

## Capabilities

### New Capabilities

- `household-inventory`: Private household access, shared storage notes, search, and stable links for NFC labels.

### Modified Capabilities

## Impact

- Introduces the first application code and tests in this project, including a mobile web UI, authenticated data access, and persistent storage.
- Requires HTTPS hosting with a stable hostname and an authentication setup restricted to the two household members.
- Adds a physical acceptance check on both household phones, including scanning a tag attached to its intended surface.
