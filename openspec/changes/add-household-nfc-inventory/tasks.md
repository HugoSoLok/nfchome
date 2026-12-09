# Tasks

## 1. Set up the app and data boundary

- [x] 1.1 Scaffold the TypeScript/Vite site and a project-base static build; verify that type checking and the production build pass and that the assets resolve under a repo subpath.
- [x] 1.2 Define the Firestore document shape and deny-by-default Security Rules for storage spots and household membership. In the Firestore emulator, verify that both allowlisted UIDs can list, read, create, and update spots; that anonymous and signed-in nonmembers cannot access them even with a known ID; and that clients cannot change membership or save invalid fields.
- [x] 1.3 Document how to run the Auth and Firestore emulators, configure a separate production project, authorize the Pages hostname, enable Google sign-in, and add the two Google accounts' Firebase Auth UIDs to the allowlist. Document viewing and editing notes in the Firebase Console without changing document IDs. Verify that local tests cannot fall back to production and that the static build contains only public Firebase web configuration.

## 2. Add sign-in and the shared notebook

- [x] 2.1 Implement Firebase Google sign-in and sign-out. Verify a blocked or canceled sign-in leaves a usable retry, a signed-in nonmember sees an access-denied state without inventory, and signing out clears private inventory from the visible app.
- [x] 2.2 Implement responsive list, detail, and create/edit views. Test that either member can save a note, the other member can see the saved changes, and blank names or locations are rejected without losing form input.
- [x] 2.3 Add search across name, location, and note. Test case-insensitive matches in all three fields, the no-results state, and clearing the query to return to the full list.

## 3. Add NFC links and hosting

- [x] 3.1 Implement the stable, copyable spot URL and restoration of the validated spot route after sign-in. Test direct loads under the deployed base path, missing spots, and preservation of the URL after editing the name, location, or note.
- [x] 3.2 Add the GitHub Pages build and deployment workflow and document the expected HTTPS base URL, rollback, and how to write a tag as an NFC URL record. Verify that a production-equivalent build loads at the configured base path without a catch-all server route and selects only the production Firebase project. Have the user authorize any personal hosting or service setup before making live changes.

## 4. Verify the end-to-end household flow

- [ ] 4.1 After authorized deployment, test on both household phones: the first member creates a spot, the second finds it on mobile data and edits it, and both can see the update. Verify one actual tag opens the same spot when signed in and returns to it after Google sign-in when signed out; repeat after moving or renaming the spot without rewriting the tag.
