# Android gallery

The design system for a future Android version of Tasty. It lives on the `android-gallery` branch and is not merged into `main` or `release`. Publishing it and when to merge are the user's decisions.

## Separation

A change to the desktop gallery must not conflict with this one, so everything on this branch stays in two folders.

| Folder | Holds |
|---|---|
| `vendor/android/` | The page module, specimens, this document, the check |
| `src/pages/[...locale]/android-gallery/` | The route |

Tokens and desktop parts are read only, and desktop parts are not used in the Android specimens. Never copy a value and never edit a shared file. If a shared file has to change, report the file, the line and the reason first.

Desktop changes arrive by `git merge main`, never by rebase. A conflict means the separation broke, so find out which shared file caused it before resolving it. To see the changes on this branch:

```bash
git diff main...android-gallery --name-only
```

## Order of work

A design reaches Android in this order.

1. This gallery. A designer session sets the design here.
2. The Android implementation, in the Android repository, built to match this gallery.

The desktop gets its second step for free: `crates/tasty-gallery` and the app share one component source, so a change in shape reaches the app with the gallery. Android cannot do that. It is built in Compose and shares no component source with this page or with the Rust gallery, so the gallery cannot make the change for it and nothing fails when the two drift. So the Android side does not set a design of its own. A design it needs goes to this gallery first, and the implementation follows.

What crosses over is values, not components. The Android theme takes them from `vendor/tokens/tasty.tokens.json`. How it does that belongs to the Android repository.

## What this system takes from the canon

| Item | Rule |
|---|---|
| Color tokens | The same as Tasty, read from the canon |
| Layout rules | The fixed limits of `vendor/RULES.md` section 10: 4 dp grid, 1 dp border, 4 dp radius, 14 sp UI type cap. Heights by place are Android's own |
| Icons | The drawings in `vendor/icons`, through `Icon` |
| Parts | Not taken. Android parts are drawn in `parts/`. The desktop components are a reference only |
| Sizes | Android's own `--tasty-android-*` tokens in `tokens/components.css`, each pointing at a canon token. The desktop UI never reads them |
| Width classes | The canon has none. Android's own, declared in `gallery/widths.jsx` |

Screens wait for the decision on how the app is used. Nothing here decides product behaviour.

## Parts

The Android app looks different from the desktop, so its parts are drawn separately. A specimen on this page draws an Android part from `parts/`, never a desktop component from `vendor/components`. The desktop parts are read for reference: what a part does, its states, its color roles. Size, shape and input are set for touch and a hardware keyboard here.

| Part | File | Desktop reference |
|---|---|---|
| Pane tab bar, with the button that opens a collapsed bar | `parts/tab-bar.jsx` | The pane tab strip |
| List popup (title or none, back row, description, rows with a glyph, a picture or a chevron, group and thin rules) | `parts/list-popup.jsx` | The context menu |
| Input popup | `parts/input-popup.jsx` | The rename dialog |
| Page frame (title row, back, actions), page popup (Git), surface frame (Explorer and the viewers) | `parts/page-frame.jsx` | `DrillDown`, the Git viewer popup, the Explorer and viewer surfaces |
| List row (two lines, lead glyph, end value or button, row check, group heading) | `parts/list-row.jsx` | `ListCtrl`, `Checkbox` |
| Mark (a short state word) | `parts/mark.jsx` | `Badge`, `Tag` |
| Feedback: Replace, Band, Reason, the note under a row, and the frame's buttons | `parts/feedback.jsx` | `CenterState`, `Toast` (replaced by a band), the `Input` error |
| Text sent by others (remote output, config lines) | `parts/remote-text.jsx` | `CodeArea`, read only |
| Form fields and the bottom bar | `parts/form.jsx` | `Input` |
| Field for a secret, with its show button, and the recovery key | `parts/secret.jsx` | `Input` |
| Multi-line editor with line numbers | `parts/editor.jsx` | `CodeArea` |
| Progress bar, row and block | `parts/progress.jsx` | `LoadingOverlay`, `PendingIndicator` |
| View switch (views of one page, one row unit) | `parts/view-switch.jsx` | `Tab` with the underline indicator |
| Diff lines (hunk header, added, removed, context, two number columns) | `parts/diff.jsx` | The Git viewer's diff |
| Terminal notice (shell exited, could not start) over a terminal view's last rows | `parts/terminal-notice.jsx` | None |
| Key combination chip and the recording field | `parts/key-chip.jsx` | `Kbd`, the keybinding editor |
| Switch at the end of a setting row | `parts/switch.jsx` | `Switch` |
| Bars on the screen's four edges and their widgets, and the picture of a layout at a screen size | `parts/bay.jsx` | The Bay |
| Easy controls button bar beside the logo | `parts/action-bar.jsx` | None |
| Floating keys: the pad over the workspace, the key pictures, the name of a held key | `parts/floating-keys.jsx` | None |

Colors stay canon tokens, except the two translucent grounds of the floating keys (`--tasty-android-pad-bg`, `--tasty-android-pad-key-bg`), which mix a canon color with transparency, and icons stay `vendor/icons`. A size an Android part needs is a `--tasty-android-*` token in `tokens/components.css` that reads a canon token, so the Android theme takes it from `tasty.tokens.json` like every other value. Adding one is a shared change: report it first, then add it with the JSON and its class in `ground-ink-rules.json`. The part file lists its tokens for the page tables.

**Pages.** A screen that covers the workspace, such as Remote and the pages under it, is a page frame: a title row with back, up to two icon actions and More, the content on the page ground, and an optional bottom bar. Content is list rows in groups, one row unit each. A row that holds a setting shows its label and, at the end, its current value; tapping it opens a list popup or an input popup. Settings is a list of such pages, each one step down from the last, and Back goes one step up. The gallery's Settings section gives the rules a new setting's row and a new page follow. Results and conditions are bands over the content; a load that fails or an empty list is a Replace in its place. There is no toast.

**Surfaces.** Explorer, the document viewer and the image viewer are not pages. Each is a surface in a tab of its own, split and closed like a terminal (decided 2026-12-15). Its head is one row unit on `bg-sidebar`: the host's alias over the whole path, cut at its start, then up to two actions. The name is in the tab and at the path's end, not on a line of its own. The head has no back button. Focus shows on the bed, as on a terminal, and on the focus edge over the head when an HTML or SVG document paints its own ground. What a link or a row opens goes to a new tab, and nothing leads back but the tabs.

**Page popups.** Git is a popup (decided 2026-12-15): a page frame in a panel over a scrim, with `shadow-modal`. The panel takes the free window area less the popup margin, at every size, and does not fit itself to its content. Its first page starts with Close; the diff and Settings check replace it inside the same panel and start with Back.

**Popup buttons.** The buttons of a popup stand in a row at the right, the confirming one last. When their labels do not fit side by side on one line, all of them are stacked, each the full width inside the popup's insets, with the confirming one on top (decided 2026-12-20). A label that is still too wide wraps and its button grows; a label is never cut. This holds for every popup, and what decides is the measured width of the labels, not the window's. The popup that lists what a save removes from a Tasty Hub slot may be wider than the others, so that its lines stay whole in landscape; in an area too short for it, its words and buttons scroll under the title.

**Back.** The system back cancels (decided 2026-12-15). It closes the popup, or goes one page back inside a page or a page popup. Over the workspace, whatever surface has focus, it opens the Tasty menu, and back once more from that menu quits the app. It never walks through the folders or files shown before.

The system back is never the only way out (decided 2026-12-17). Every page, popup, menu and recording returns to the workspace by what is on screen alone: a back, close or cancel button, or a tap outside a popup. The system back is one more way to do the same. iOS has no system back, and the two apps share one design. A page has back in its title row, the first page of a page popup has close, an input popup has a cancel button, and a list popup closes on a tap outside.

**App words.** The remote screens' words live in `strings/remote.js`, the Settings pages' in `strings/settings.js`, Easy controls' in `strings/quick-actions.js`, the floating keys' in `strings/floating-keys.js`, the bars' and the Layout pages' in `strings/screen-sizes.js`, Tasty Hub's in `strings/hub.js` and pairing's in `strings/pairing.js`, in English, with all four languages beside it where the entry has them (written by Codex), one entry per string with its arguments, so the app copies them as they are. The names of the app's languages are values in `strings/settings.js`, each in its own words, and are not translated. `strings/length-samples.js` holds ja, ko and zh-Hans drafts used only to check lengths; they are not translations. The terminal notice's words live in `strings/terminal.js` in all four languages, written by Codex, so the app copies each language as it is. Page prose stays in `gallery/copy.js`.

**Pairing.** Remote › More › Paired computers opens the list (decided 2027-01-01). Back returns to Remote. The plus button opens the scanner. An image works even when camera access is off. Check the read-only server and the first eight characters of the computer ID before connecting. The computer picks the Hub default or a self-hosted server when it creates the invitation. Each device obtains its own credentials separately.

The sample uses a five-minute invitation and simulates the computer’s two-minute approval wait. Both are configurable. The phone counts down to the invitation’s expiry from `expires_unix`. The computer can end the wait earlier. The name comes from the computer and cannot prove identity. Compare all six digits, including leading zeros, and approve on the computer. Rejection leaves the invitation open. Approval or a replacement invitation closes it. A timeout alone cannot tell the phone whether approval succeeded. If the computer fails to respond or the connection drops before the code appears, the computer may already list this phone under Paired devices. If only the computer lists the phone, unpair the phone there before making another invitation.

Only a successful result for the current attempt adds a computer. A normal connection and remote attach each have their own status. Unpair closes the selected computer’s connections and removes its ID on this phone alone. Leaving the confirmation clears the selection for removal.

The optional `onPress` handlers serve the live sample only. Without a handler each part keeps its static rendering. The sample uses public display values in memory and has no camera, QR payload, server connection or persistent storage.

**Menus.** Every menu on Android is a list popup in the middle of the window, over a scrim: the tab menu a long press opens, the Tasty menu the logo or the system back opens, and any menu added later. It is never a context menu at the finger, as a right click opens on the desktop. One list drops down from its button in the tab bar instead: the workspaces (decided 2026-12-20). Its title names what was pressed. A tap on a row runs it; a tap on the scrim or the system back closes it. The Tasty menu opened by the system back is the one exception: back quits the app, and the second line of its title says so. A row that is not available stays in place, disabled, and is never hidden. The dropped down list has no title, and a menu the user made for an Easy controls button has none either: it starts with its description when it has one, and a menu opened from one of its rows takes its place in the same popup, under a back row that names that row.

**Floating keys.** The pad is the one part that floats over the workspace without a scrim (decided 2026-12-19). It is on after a new install. Whether it shows and where it stands belong to a layout. It stays under the top row's tab bar and between the bars, so the tabs, the bars, the Easy controls buttons and the logo are always in reach, and it never leaves the workspace. A popup's scrim and a page cover it. The whole pad is the handle: a press that moves drags it and types nothing, and a press that is released in place types once. It types what a hardware keyboard would, and it never opens or closes the on-screen keyboard. Its keys show a picture, and holding one shows its name.

**Bars.** Each edge of the screen can have one bar: two sidebars in three widths, and a top and a bottom bar one row high (decided 2026-12-20). A bar holds the logo, the workspaces (a sidebar only) and the Easy controls buttons. A bar takes its room from the workspace and covers nothing. The workspace list button, which drops down the workspaces, is not on a bar: it stands next to the logo in the tab bar in each layout that shows it. The logo and the buttons are each in one place: on the bar that holds them, or in the tab bar at the top right when no bar that is on does. So the Tasty menu is always on screen, or behind the button that opens a collapsed bar. Every bar ends with Collapse, and a button before the tabs of the top left pane brings it back. Four actions do the same from an Easy controls button or a key the user sets, with no default key. The bars stay while the on-screen keyboard is open. They only show things: what a button, a key or a menu does is the same with and without them.

**Layouts and screen sizes.** A layout has a name and holds the bars, whether the Easy controls buttons, the workspace list button and the floating keys show, and the pad's place (decided 2026-12-23). A screen size, the width and height of the app's window, picks one layout, and several sizes can pick the same one. At most five layouts are active; a size picks among those. The rest are spare: they are kept, can be any number, and are changed, made active or deleted on their own page. From 100 spare layouts on, Settings and the Layout page show a warning until some are deleted.

Each orientation has defaults (decided 2026-12-20): landscape has a left sidebar with the logo and the workspaces, portrait has no bar and the workspace list button. The first size starts with them, without a question. A new size opens a popup once the window has rested at it: the defaults, or one of the active layouts, each with its picture at that size. A size that has a layout keeps it until the user picks another or clears the choice. Closing the popup any other way is no answer, and it asks again the next time. Until there is an answer the window shows the nearest size's layout, and a bar collapsed meanwhile is so in that window alone: nothing is kept, for either size. Picking the layout on screen takes that over, and any other starts with every bar open. What an earlier version kept for each size is not read: the app starts with the default layout (decided 2026-12-23). Whether a bar is collapsed belongs to the size, not to its layout. What the buttons and the pad's keys are, and the keybindings, are the same in every layout. A setting about how the workspace is laid out goes to a layout's page; a setting about what a thing does does not.

**Moving settings.** Settings leave and enter the app in parts: Language, Layout, Keybindings, Easy controls and Floating keys (decided 2026-12-23). A file and a Tasty Hub slot hold the same parts, and the same two pages pick what goes out and show what comes in before it is applied. Nothing is saved or applied until the user does it. Layout takes the active layouts out, and what comes in is added to the spare ones, so an import never changes the screen. The other parts replace the ones here. A part another platform saved, one this version cannot read and one Android does not use are each named on the page, never dropped in silence. Just before an import is applied it is worked out again, and when it would do something else than the page showed, nothing is applied and the page shows the new list. An import ends as applied or as cancelled, and the words claim no more than that, as a language the user chose since then stays; when the disk allows neither end, a band says so until Try again, the next start or the next import has ended it. A result whose page is no longer open waits on Import and export, apart for what goes out and what comes in. A warning or an error stays until the user has seen it, whatever else ends or starts meanwhile, and says which file or slot it is about. Two imports have no name there: one that went back when the app started, as its name is not kept, and one from a slot that ended after signing out, as the slot is no longer to be seen here. A warning or an error puts a mark on that row of Settings. A settings document is at most 4 MiB, and one SVG icon in it at most 256 KiB.

**Tasty Hub.** An account has three slots. A save that replaces a part another platform saved, or removes whole parts, names them and asks once. Data older than what this device remembers is refused, and so is an account whose key state is gone from the Hub (decided 2026-12-23). A key state the app cannot read closes all three slots: in a newer format it asks for an update and offers nothing else, and one that makes no sense can be tried again or replaced by clearing all three slots (decided 2026-12-24). With no key state the three slots are empty, and a passphrase, if wanted, is set before the next save; the page speaks neither of encryption nor of a passphrase that is off. The user can delete the device's record of the account after a question that names the risks and says when the slots are not encrypted, and the device then starts as a new one. Signing out does not delete that record. It deletes the key and then the sign-in, and only then tells the Hub; when the device cannot delete one of them it is still signed in, and says so. When the Hub cannot be told of a sign-out, the device is signed out all the same, and a band says that the connection may still be on Tasty Hub and can be ended on its website. A passphrase turned off on another device makes a newer key state, and is taken over without a question or a warning, as the account is the same (decided 2026-12-24); off in the same key state it is refused with no way to accept it. The Tasty Hub page says whether the slots are encrypted as soon as the Hub has said it, and shows no value it cannot be sure of. A save or a clear that the Hub refuses, or does not answer, is followed by reading the slot again, and the words claim only what that shows: they name nobody, as a slot can be cleared on the website too and an earlier save of this device may be what is there. A change of the passphrase, of the recovery key or of all three slots ends as failed with nothing changed, as changed in the meantime, or as not known until it is checked again; after a try without an answer, the words do not say that it was not made, unless the state read since shows it: the account is newer, and the key state is not. While an earlier change is not known, a later one that is refused and not read again says nothing that would deny the earlier one. A failure is told of this attempt only, never as a slot or an account that is unchanged, as another device may have changed it meanwhile. That a save or a clear is not known is said also while the slots cannot be read. Words that send the user to the newer contents stand only where this version can show them, and what a band about a slot says is picked when it is drawn, by what the app last read of the slot. Once a save or a clear is sent it cannot be cancelled or left with Back (decided 2026-12-25). Settings that were to come from a slot are not taken when the slot is no longer what the page showed: the band names what changed, and a new passphrase or key is not called a change of the contents. The app holds one state for all its windows, so a result is told once: where the work began, in another window that shows the progress of the same slot, or on Import and export. Nothing counts as seen while the app is in the background. When Android closes the app, a save, a clear or a result that was not seen is not told after the next start; the slot's page then shows only what the slot is now. A change of the passphrase, of the recovery key or of all three slots holds the slots, the passphrase and signing out until it is known; a save or a clear of one slot that is not known leaves a band and holds nothing. A new recovery key is kept until then and shown only once the change is confirmed. It is thrown away when that change can no longer arrive, as the Hub refused it, has a newer key state, or had a slot saved or cleared since it was sent. Signing out, another account and closing the app throw it away too, although the change may still arrive then. While nothing in the account has changed since, it is kept in memory, the band says so, and when the change turns out to have been made the key opens over the Hub page, never over another page the user is on. The app never stores the key, but notes that one was made, so when Android closes the app before the user has confirmed it, the Hub page says so and leads to a new one (decided 2026-12-25). The note stays until the Hub page was read and shows whether that change was made. A damaged slot is cleared only after a question, and what follows says which slots were cleared. A slot that only a newer version of Tasty can open is not damaged: a change that has to save every slot again stops before it is sent, names that slot, asks for an update, and does not offer to clear it (decided 2026-12-25). The Hub passphrase locks all three slots, and the page says so plainly while they are not locked. The passphrase on screen is always called the Hub passphrase where it could be taken for an SSH key's. Its recovery key is shown once, when it is made, and opens the slots when the passphrase is forgotten. A device that remembers the key to the slots opens them even when the passphrase and the recovery key are both lost, so the words speak only of new devices and of devices that no longer have that key. Signing out deletes the sign-in and the key; a sign-in that expired leaves the key. A sign-in that expires while a change is not confirmed is made again from where the change waits, with the same account; another account is not taken, and the change stays (decided 2026-12-24). A kept sign-in or key that cannot be read is neither: the page says so and offers to try again. When the device's secure storage did not open, the words name the storage, as the key to the slots is in it too; for any other reason they say that the sign-in or the key could not be read, as either can be the cause. The same holds for the device's record; only a damaged one can be deleted, after a question of its own, and a record that could not be written is told without calling the action failed (decided 2026-12-24). When a passphrase or a recovery key does not open the slots, the words name both causes, a wrong one and changed data, as they cannot be told apart. A secret is typed in the one secret field, which hides it until the user shows it with the eye button.

**Long press.** A long press gives one haptic tick when it is reached, and the pressed target keeps its pressed ground while its popup is open.

**On-screen keyboard.** Opening a popup leaves an open on-screen keyboard open, and a popup never pushes the keyboard away. The one exception is a list popup in the middle of the window with no room over the keyboard for its border, one row of the list and the row that stays under the list, when it has one: under 50 dp, or 98 dp with that row, the keyboard closes (decided 2026-12-24). The popup centres in the window area above the keyboard; when that area is short, its rows scroll (Lists that scroll).

**The user's choices.** Tasty gets in the way of the user's choices as little as it can. It does not change the screen state the user set up, such as the keyboard, the window size or the font scale. It also adds no special handling for when that state does not fit, with two exceptions: a list popup always opens with a row in view that can be picked (Lists that scroll), and a popup with a field keeps the field and the reason under it in view (Popups with a field). Any other popup in a cramped area follows the same rules as anywhere else, and if it is too tight, the user changes the keyboard or the window.

**Popups with a field.** In an area too short for the whole popup, with or without the keyboard, parts give way in turn and only as far as needed: the margin over and under the popup, the insets over the field, over the buttons and under them down to `space-xs`, then the title row (decided 2026-12-24). When it still does not fit, the words, the field and the buttons scroll as one with the lane, and the popup opens where the focused field and its reason are whole in view. No line, field or button is cut where it opens and at the very end. In between it rests where nothing is cut when there is such a place near; when there is none, as the height stays the one it opened with, part of one may be out of view there. Every part can be reached by scrolling (decided 2026-12-25). A reason or a hint under the field is never left out, so a user always sees why a value is not taken. With one field and a row of two buttons, all of it shows from 226 dp up, the title goes under 158 dp, and it scrolls under 110 dp; a reason on one line adds 19 dp to each. A phone on its side leaves about 122 to 126 dp over the keyboard, so there the field and both buttons show. The keyboard stays open at every height. Its action key does what the confirming button does: while that button is available it does the same, also with an empty field where the popup takes one, and otherwise it changes nothing and leaves the popup and the keyboard open, with the reason in view when there is one. Before the last field of an SSH question it goes to the next one. This holds for every popup with a field; one with words and buttons alone keeps its title and scrolls under it.

**Lists that scroll.** This applies to every Android popup and list. Scrolling is allowed, but it must always show:

- A list shows whole rows only. Every item is one row unit, a group heading included. A group rule sits inside the top edge of its first row. The list area is a whole number of rows tall, and scrolling comes to rest on row edges.
- While any row is out of view, a scroll lane stands at the right of the list for the whole time, not only during a scroll. It has a chevron at each end, lit when rows lie that way and dimmed when that end is reached, and a thumb between them. A row cut at the edge never stands in for it.
- A short area follows the same rules: the whole rows that fit, at least one. When a popup's title, its description and one row do not fit together, these give way in turn, and only as far as that row needs: the description, the margin over and under the popup, then the title row. A row that stays under the list does not give way. The keyboard stays open, unless the popup's border, one row and that row do not fit even then. A list opens at its top, or just far enough down that a row that can be picked is in view: a heading or a row that is not available is never all it shows. When its height changes while it is open, it moves only if no such row is left in view. If whole rows and a clear lane ever conflict, the lane wins.
- A page whose content is a run of parts (rows, group headings, bands, text blocks) scrolls by the same rules with one difference. Its parts are not all rows: a band and a text block have heights of their own, and the content area follows the screen, so the area cannot be a whole number of rows. A page comes to rest with the top edge of a part at the top of the area and keeps the lane; the last part in view may be cut at the bottom edge. The whole-number height is for a popup's list, whose items are all one row unit.
- A Narrow sidebar is as wide as one cell, so a lane beside the cells would take half of them. Its lane is the two ends alone, over and under the rows, lit and dimmed the same way, for as long as a row is out of view.
- The lane goes with whatever scrolls, rows or not. A form, the multi-line editor, and a message or progress block in place of the content, when taller than the area, scroll as the page's content and have the same lane for as long as part of them is out of view. They are not a run of parts and have no edges to rest on, so they rest where the scroll stops. So there are three cases: a popup's list has a whole-number height and rests on row edges, a page of parts rests on a part's top edge, and these four rest anywhere.

The Touch, Widths and Shared parts sections predate this rule and still draw desktop components.

Token lengths read as dp and type sizes as sp, one to one. The baselines in `gallery/touch.jsx` are comparison points with their sources. They are not Tasty values.

## Page

**Specimens show everything.** A specimen draws a popup or list with every row in view. The frame grows past the real screen when it has to, and a line under it says what the app shows at the real size. Scrolling is shown only in a scroll specimen, a block marked `data-scroll-specimen`, which is the Scrolling spec of Popup menus. That spec holds the lane and its states.

- `gallery/index.jsx` exports `page` and a default route, the form of `vendor/gallery/<page>/index.jsx`. Each section has its own file, listed in `NAV`. `?audit=1` mounts every stage, as on the desktop gallery.
- Prose is in `gallery/copy.js`. A slot with no text draws nothing. Labels and spec tables stay in the section files.
- `gallery/states.jsx` names the desktop contracts each specimen draws.
- Specimens stay inside the route's one `[data-gallery-page]`, because `specimen.css` and the shared rules scope to it.
- Tokens arrive through `Base.astro`. `design/kit.css` and `specimen.css` arrive through the route.
- Keep Android components out of `vendor/components` and `vendor/ui_kits/terminal`. `src/lib/vendor-assets.ts` gathers the CSS of those two folders into the desktop `kit.css`.
- A translation key in `src/lib/i18n/` is a shared change. Page prose stays in this folder, in English on every language path, and Codex writes it.
- A new icon changes `vendor/icons` and `Icon.jsx`, which are shared. Report it first.
- Keep local paths and local folder names out of this folder. The repository check reads it too.

## Viewing it

```bash
npm ci
npm run dev
```

The page is at `/android-gallery/`, and at `/ko/android-gallery/` for Korean. For the built page, run `npm run build` and `npm run preview`. The preview server stays running in the background and prints its port, which moves on if the default is taken. Stop it with `npx astro preview stop`.

## Checks

Run these from the repository root.

```bash
npx playwright-core install chromium
npm run build
node --test vendor/android/check/pairing-model.test.mjs
node --test vendor/android/check/pairing-live.test.mjs
node vendor/android/check/check-android.mjs
npm run check-links && npm run check-sitemap && npm run check-contrast
```

`npm run check-contrast` measures only the chrome around the specimens on this page. `check-android.mjs` measures inside them, with the gallery's own measure function, on every language path in Mocha and Latte at 1440 and 390 wide. Before measuring, the check waits for the Astro islands to hydrate, every `Stage` to mount and each frozen cell to apply its state. If the page does not settle within 120 seconds, the check reports what is still pending and fails that pass without measuring it.

The check also fails on a page error, page-level horizontal scroll, a missing `noindex`, or nothing measured. It also fails on a box that scrolls vertically outside a scroll specimen, and on text cut by the top or bottom edge of whatever clips it, anywhere on the page. Sideways cuts are allowed, such as a tab cut at the end of a tab row.

Frozen cells are read through the rows of `vendor/tokens/ground-ink-rules.json`, and a cell for a desktop contract is measured against its row. That file is shared, so an Android contract has no rows there. The measure function skips the inside of a cell, so a `data-contract` cell with no row would go unmeasured, and the check fails on one. It also fails on a cell whose `data-parts` the measure rejects, as `npm run check-contrast` does. Draw an Android-only state without `data-contract`, and it is measured as ordinary text and shapes at 4.5 and 3. The check does not fail on a contract row missing from this page, because the desktop gallery holds those cells.
