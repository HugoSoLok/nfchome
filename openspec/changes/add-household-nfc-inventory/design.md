# Design

## Context

`nfchome` has OpenSpec configuration but no application stack or existing data to migrate. See [the proposal](./proposal.md) for motivation and [the spec](./specs/household-inventory/spec.md) for the behavior contract. The user prefers to host on GitHub and does not want to manage a server. GitHub Pages serves static assets, so it cannot enforce household membership or persist notes.

## Goals / Non-Goals

**Goals:**

- Use GitHub Pages for the application shell and managed services for authentication and storage.
- Keep authorization at the data boundary, independent of what the client UI displays.
- Preserve NFC links across edits and app releases without special browser NFC support.

**Non-Goals:**

- No application server to operate, public access to inventory, or household administration UI.
- No device-specific NFC integration, offline caching of private notes, or separate search service.

## Decisions

1. **Deploy a static TypeScript single-page app with Vite to GitHub Pages.** Use a GitHub Actions Pages build and configure the asset base path for a project site. The HTML, JavaScript, and publishable configuration are public; no notes, member addresses, or privileged keys belong in the repository or Pages build. An all-in-one managed app host could simplify routing, but would move the UI off GitHub Pages. A self-managed cloud server adds patching and backup work.
2. **Use Firebase Authentication with Google sign-in and Cloud Firestore.** Use the two approved personal Google identities and register the site's hostname as an authorized Firebase Auth domain. Deny inventory access by default. Firestore Security Rules allow reads, creates, and updates only for Firebase Auth UIDs on an administrator-managed household allowlist. Google sign-in alone does not grant access; the browser cannot manage the allowlist. Ship only Firebase web configuration, never service account credentials. This avoids a separate mail sender and a backend that needs manual resumption after an idle period.
3. **Use one Firestore document per drawer, box, or shelf.** Use a generated, stable document ID and store the name, location, and plain-text note. Validate writes in the app and Firestore rules, and render notes as text. For household-scale data, fetch the authorized list and filter by case-insensitive substring across all three fields in memory rather than adding a search service. Keep persistent offline storage disabled. Use the Firebase Console for occasional record maintenance without changing document IDs.
4. **Encode a stable HTTPS URL in the tag.** Use a project-base URL with a fragment route such as `https://owner.github.io/repo/#/spots/<spot-id>`. The server receives a request for the app shell rather than a nested path that GitHub Pages might return as a 404. Start Google sign-in from an explicit tap using the Firebase popup flow, retain the requested spot ID, and resume the internal spot route after sign-in. Validate the ID and reconstruct the internal route instead of accepting arbitrary redirect URLs. A name-based URL would break after renames, and Web NFC would make the flow browser-dependent.
5. **Keep development data separate.** Use the Firebase Auth and Firestore emulators for development and rules tests, and a separate hosted Firebase project for real records. If a hosted development project is needed for device testing, give it its own project configuration and sample data. The deployed Pages build points only at production; local development does not fall back to production.

## Risks / Trade-offs

- **Repository, account, or hostname changes can invalidate physical tags.** Choose the lasting URL before labeling more than one test spot. If changing hosts later, retain the original URL as a redirect where possible.
- **Incorrect backend rules could expose notes even if the UI asks for sign-in.** Verify that anonymous and authenticated nonmembers cannot read, insert, or update through the backend, including when they know a valid spot ID.
- **Popup behavior can differ across mobile browsers.** Test the signed-out scan and Google sign-in flow on both phones before producing more tags. If sign-in is blocked or canceled, preserve the destination and show an actionable retry.
- **Tags can behave differently on different surfaces or phones.** Program one URL record and test it on both phones on the intended surface before labeling the rest.

## Migration Plan

There is no existing inventory to migrate. When implementation is explicitly requested, set up the personal repository and Firebase project, deploy restrictive Firestore rules, authorize the two household accounts, and verify access before publishing to Pages. Use only a personal, authorized deployment environment. Deploy the site over HTTPS and test a single tag. Roll back a bad UI build by redeploying the previous known-good build at the same URL; do not delete Firestore data as a rollback step.
