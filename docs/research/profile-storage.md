# Backend-free storage and sharing of a household profile

Research primer for ticket #12 on map #1. It informs the decision ticket #17 ("Household profile storage and sharing").

- **Question:** how can a static page keep a private **household profile** (see `GLOSSARY.md`) on the device, and let two people share it across their devices, without a backend?
- **Constraints from the map:** a static site; all computation in the browser; no backend, accounts or telemetry; $0 a month. The profile is a few kilobytes of structured data, it is highly sensitive, and it must never reach the repository or any server the project runs.
- **Dates:** browser documentation was checked on 2026-11-10 and 2026-11-11. Where a vendor page shows its own date, the Sources list gives it. Browser storage policy changes often, so re-check the vendor pages before relying on a figure.
- **Tax year:** not applicable. This primer has no tax figures.
- **Examples:** every example household and figure here is fictional.

## Findings

1. **On the device, IndexedDB is the default choice. localStorage works for a few kilobytes but is limited.** localStorage is capped at 5 MiB per origin, stores only strings and blocks the page while it runs. IndexedDB and the Origin Private File System (OPFS) share a browser-managed quota that is far larger than a profile needs. In every browser this storage is *best-effort* by default. It always disappears when the user clears site data, and `navigator.storage.persist()` only protects it from automatic eviction.
2. **On Safari, the on-device copy is a cache, not the record.** With tracking prevention on (the default), Safari deletes all of a site's script-written storage after seven days of Safari use without the user interacting with that site. Home Screen web apps keep their own day counter, which resets whenever the app is used. Whatever the choice, the app needs a copy outside the browser: an exported file, a shared file, or a code.
3. **Only Chromium browsers can write back to a file the user picked.** The File System Access API is in Chromium on desktop (since version 86) and on Android (since 132, per MDN's compatibility data). Mozilla's position on it is "negative" and WebKit's is "oppose". Everywhere else, the portable baseline is to download a file to save and pick a file with `<input type="file">` to load.
4. **Our fictional example profile shrinks to under 1 KB of text.** A fictional two-person profile of about 5 KB of formatted JSON compresses to 670 bytes. In URL-safe base64 that is 894 characters, or 952 with encryption overhead. That fits easily in a copy-paste code or a URL fragment (Chrome accepts URLs up to 2 MB), and it fits in a QR code (version 40 holds up to 2,953 bytes).
5. **A URL fragment never reaches the web host, but the link persists in other places.** Browsers strip the fragment (the part after `#`) from HTTP requests and from the `Referer` header. The full link still lands in browser history, and in synced history. Chrome sync history is readable by Google unless the user sets a sync passphrase; Firefox Sync and Safari's iCloud history are end-to-end encrypted. The link also lands on the servers of whatever chat or email service it is pasted into. An unencrypted link to a profile is the profile.
6. **Passphrase encryption protects copies outside the app, not the app itself.** Web Crypto offers PBKDF2 and AES-GCM in every current browser, on HTTPS pages only. It has no Argon2id or scrypt, which OWASP prefers for passwords. Encryption protects exported files, cloud copies, pasted codes and synced links from anyone without the passphrase. It does not protect against the page's own code (the host, or a compromised build or dependency), malware or extensions on an unlocked device, a guessable passphrase, or a forgotten one, which loses the data for good.
7. **No option syncs automatically without a third party, and every file-based option is last-writer-wins.** Without a project registration, the realistic form of sync is a file in a cloud folder the household already uses. Only desktop Chromium can write that file back in place, and when two people save at once, Dropbox creates a "conflicted copy". A direct Google Drive or Dropbox integration is free, but it needs a developer registration owned by the project and the vendor's SDK on the page, which strains the "no accounts" fixed point. iCloud's web API (CloudKit JS) requires the Apple Developer Program at 99 USD a year, which breaks the $0 rule.
8. **Concurrent edits can be detected cheaply, but merging them costs more.** A revision counter plus the revision each edit started from lets the app see that two copies diverged. Merging them takes either a field-by-field merge the app writes itself, or a CRDT library such as Automerge, a WebAssembly dependency that is large for a few kilobytes of data.
9. **Versioning uses one recurring pattern.** Prior art keeps a `schemaVersion` number in every stored and exported copy and runs a chain of migration functions on load. The app refuses, or opens read-only, a file written by a newer app version. This matters here because two devices, or two people, can run different app versions against the same file. Zustand's persist middleware discards stored data whose version does not match, unless a `migrate` function is supplied. That default is a hazard for this project.
10. **The closest prior art is KeeWeb, and Excalidraw and PrivateBin show the fragment-key pattern.** KeeWeb is a single HTML file that opens an encrypted KeePass file from local disk, Dropbox, Google Drive or OneDrive. Excalidraw and PrivateBin put the decryption key in the URL fragment so the server stores only ciphertext. Both say plainly that you still trust whoever serves the JavaScript. Actual Budget's optional end-to-end encryption leaves the on-device data unencrypted and recommends full-disk encryption.

## Browser storage

### Terms

- **Origin:** a scheme, host and port, such as `https://example.github.io`. Browsers keep storage and quota per origin. Every site under one host and port, regardless of path, shares one storage area ([MDN, quotas](https://developer.mozilla.org/en-US/docs/Web/API/Storage_API/Storage_quotas_and_eviction_criteria); [Web Crypto §6.2](https://w3c.github.io/webcrypto/)). This matters for hosting: for example, a GitHub Pages project site shares its origin with every other project site of the same user.
- **Best-effort storage:** the default. It persists "as long as the origin is below its quota, the device has enough storage space, and the user doesn't choose to delete the data" ([MDN, quotas](https://developer.mozilla.org/en-US/docs/Web/API/Storage_API/Storage_quotas_and_eviction_criteria)).
- **Persistent storage:** storage the origin has asked to keep, through `navigator.storage.persist()`. It is evicted only when the user chooses to clear it ([MDN, quotas](https://developer.mozilla.org/en-US/docs/Web/API/Storage_API/Storage_quotas_and_eviction_criteria)).
- **Eviction:** the browser deleting an origin's data without the user or the site asking. It removes all of an origin's data at once, never part of it ([MDN, quotas](https://developer.mozilla.org/en-US/docs/Web/API/Storage_API/Storage_quotas_and_eviction_criteria)).

### The four mechanisms

**localStorage (Web Storage).** This is a synchronous store of string key/value pairs. Browsers allow 5 MiB of localStorage per origin and throw `QuotaExceededError` beyond that ([MDN, quotas](https://developer.mozilla.org/en-US/docs/Web/API/Storage_API/Storage_quotas_and_eviction_criteria)). The Chrome team's guidance is to avoid it, because it is synchronous, holds only strings and is not available in workers ([web.dev, Storage for the web](https://web.dev/articles/storage-for-the-web)). A few kilobytes of JSON fit easily, so the main costs are the blocking API and the missing structure.

**IndexedDB.** This is an asynchronous, transactional object store. It is supported in every modern browser ([web.dev, Storage for the web](https://web.dev/articles/storage-for-the-web)). It can hold structured objects directly, including non-extractable `CryptoKey` objects ([Web Crypto §6.2](https://w3c.github.io/webcrypto/)) and File System Access handles ([Chrome, File System Access](https://developer.chrome.com/docs/capabilities/web-apis/file-system-access)). It has its own database version number and an `upgradeneeded` event for changing its structure ([MDN, upgradeneeded](https://developer.mozilla.org/en-US/docs/Web/API/IDBOpenDBRequest/upgradeneeded_event)).

**Origin Private File System (OPFS).** This is a file system private to the origin and "not visible to the user". It is subject to the same quota as IndexedDB, and clearing site data deletes it ([MDN, OPFS](https://developer.mozilla.org/en-US/docs/Web/API/File_System_API/Origin_private_file_system)). It is supported in Chrome 86, Firefox 111 and Safari 15.2 ([MDN browser-compat-data, `StorageManager.getDirectory`](https://github.com/mdn/browser-compat-data/blob/main/api/StorageManager.json)). Its strength is fast, in-place access to large files from workers. A profile of a few kilobytes gains nothing over IndexedDB.

**File System Access API.** This API lets the page show the operating system's open and save dialogs (`showOpenFilePicker`, `showSaveFilePicker`) and then write back to the very file the user chose. Handles to those files can be stored in IndexedDB. Permission is not always kept between sessions, so the app checks it with `queryPermission()` and re-asks with `requestPermission()` ([Chrome, File System Access](https://developer.chrome.com/docs/capabilities/web-apis/file-system-access)).

- **Remembered access:** since Chrome 122, a returning user can grant "Allow on every visit" so that the app keeps access to a file indefinitely ([Chrome, persistent permissions](https://developer.chrome.com/blog/persistent-permissions-for-the-file-system-access-api)).
- **Support:** Chrome desktop since 86 and Chrome Android since 132; not in Firefox or Safari ([MDN browser-compat-data, `Window.showSaveFilePicker`](https://github.com/mdn/browser-compat-data/blob/main/api/Window.json)). Brave keeps it behind a flag ([Chrome, File System Access](https://developer.chrome.com/docs/capabilities/web-apis/file-system-access)).
- **Vendor positions:** Mozilla's position is "negative" ([mozilla/standards-positions#154](https://github.com/mozilla/standards-positions/issues/154)) and WebKit's is "oppose", citing security ([WebKit/standards-positions#28](https://github.com/WebKit/standards-positions/issues/28)). Do not expect them in Firefox or Safari.
- **Why it matters here:** it is the only API that lets the app keep one real file, such as one in a cloud-synced folder, up to date without a fresh download each time.

### Capacity

| Browser | Best-effort quota per origin | Persistent quota per origin | Source |
|---|---|---|---|
| All, localStorage | 5 MiB (plus 5 MiB sessionStorage) | same | MDN |
| Firefox | smaller of 10% of disk or 10 GiB (group limit per site) | 50% of disk, capped at 8 TiB | MDN |
| Chrome and Chromium | 60% of total disk | 60% of total disk | MDN |
| Safari 17+ / iOS 17+ (browser apps) | about 60% of total disk; 80% across all origins | same | WebKit blog, MDN |
| Chrome incognito | about 5% of disk | n/a | web.dev |
| Chrome with "clear site data on close" | about 300 MB | n/a | web.dev |

Sources: [MDN, quotas](https://developer.mozilla.org/en-US/docs/Web/API/Storage_API/Storage_quotas_and_eviction_criteria); [WebKit, Updates to Storage Policy](https://webkit.org/blog/14403/updates-to-storage-policy/); [web.dev, Storage for the web](https://web.dev/articles/storage-for-the-web).

Capacity is not a constraint for a profile of a few kilobytes, even with saved scenarios. What decides the matter is whether the data survives.

### Persistence and eviction

**How browsers evict.** All three engines evict best-effort origins in least-recently-used order when the device runs low on space, or when total browser storage passes the browser's cap. Chrome's cap is 80% of disk. Persistent origins are skipped ([MDN, quotas](https://developer.mozilla.org/en-US/docs/Web/API/Storage_API/Storage_quotas_and_eviction_criteria)). WebKit says the same, and also skips an origin with an open page ([WebKit, Updates to Storage Policy](https://webkit.org/blog/14403/updates-to-storage-policy/)). Chrome's research finds that the browser "very rarely" clears data on its own, and that users clearing storage by hand is "far more common" ([web.dev, Persistent storage](https://web.dev/articles/persistent-storage)).

**How `persist()` is granted:**

- **Firefox** shows the user a permission prompt ([MDN, quotas](https://developer.mozilla.org/en-US/docs/Web/API/Storage_API/Storage_quotas_and_eviction_criteria)).
- **Chrome and most Chromium browsers** decide without a prompt. They weigh site engagement, whether the site is installed or bookmarked, and whether it may show notifications. This doc dates from 2020 ([web.dev, Persistent storage](https://web.dev/articles/persistent-storage)).
- **Safari 17+** fully supports the Storage API and "grants a request based on heuristics like whether the website is opened as a Home Screen Web App" ([WebKit, Updates to Storage Policy](https://webkit.org/blog/14403/updates-to-storage-policy/)).

**Safari's seven-day rule.** Since March 2020, Intelligent Tracking Prevention deletes "all of a website's script-writable storage after seven days of Safari use without user interaction on the site". That covers IndexedDB, localStorage, sessionStorage and service worker caches. Web apps added to the Home Screen "have their own counter of days of use", and WebKit would treat their data being deleted as "a serious bug" ([WebKit, Full third-party cookie blocking and more](https://webkit.org/blog/10218/full-third-party-cookie-blocking-and-more/)). MDN, last modified January 2026, still describes this proactive eviction as Safari-only ([MDN, quotas](https://developer.mozilla.org/en-US/docs/Web/API/Storage_API/Storage_quotas_and_eviction_criteria)).

**What persistence does not cover.** No persistence setting survives the user clearing site data. On Chrome, the setting "Clear cookies and site data when you close all windows" also cuts the quota to about 300 MB ([web.dev, Storage for the web](https://web.dev/articles/storage-for-the-web)), and its name says the rest: the data goes when the browser closes.

### Private windows

MDN says only that private modes "may apply different quotas, and stored data is usually deleted when the private browsing mode ends" ([MDN, quotas](https://developer.mozilla.org/en-US/docs/Web/API/Storage_API/Storage_quotas_and_eviction_criteria)). Per browser:

- **Chrome incognito:** storage works, with a quota of about 5% of disk ([web.dev, Storage for the web](https://web.dev/articles/storage-for-the-web)), and it is discarded when the session ends.
- **Firefox private browsing:** IndexedDB was long unavailable. Mozilla's meta bug "Support IndexedDB in Private Browsing Mode (with encrypted disk storage)" was resolved as fixed on 2024-03-04 ([Bugzilla 1639542](https://bugzilla.mozilla.org/show_bug.cgi?id=1639542)). I could not confirm from release notes which release first enabled it by default.
- **Safari private browsing:** I did not find a current WebKit statement of its storage behaviour. See the caveats.

In every case, a profile entered in a private window is gone when the window closes, unless it is exported. The app can treat a private window as "demo mode" or warn the user. It has no reliable, standard way to detect one.

### Comparison

| | localStorage | IndexedDB | OPFS | File System Access (real file) |
|---|---|---|---|---|
| Capacity | 5 MiB | browser quota (GBs) | browser quota (GBs) | the disk |
| API | sync, strings | async, structured | async, worker sync | async |
| Survives clearing site data | no | no | no | **yes** (the file lives outside the browser), but the stored handle is lost |
| Safari 7-day rule | deleted | deleted | not listed in the 2020 post; check | n/a (Safari lacks the API) |
| Visible to the user | no | no | no | yes, an ordinary file |
| Browsers | all | all | Chrome 86, Firefox 111, Safari 15.2 | Chromium only (desktop 86, Android 132) |

OPFS is not in the list of storage types the 2020 seven-day post names, because it did not ship in Safari until 15.2. Safari's 2023 storage policy post counts "File System" among the storage APIs under its quota and eviction policy ([WebKit, Updates to Storage Policy](https://webkit.org/blog/14403/updates-to-storage-policy/)). Assume it is evicted along with everything else.

### Threat model for on-device storage

- **Device lost or stolen:** browsers do not encrypt site storage themselves. The Web Crypto spec warns that even key material "may be persisted to disk, possibly unencrypted", and that "any application or user that has access to the device storage may be able to recover" it ([Web Crypto §6.2](https://w3c.github.io/webcrypto/)). Protection therefore comes from the device lock and the operating system's disk encryption. Actual Budget makes the same recommendation for its own unencrypted local data ([Actual Budget, sync docs](https://actualbudget.org/docs/getting-started/sync/)).
- **Someone else using the same unlocked computer account or browser profile:** they can open the site and read the profile, as can browser developer tools.
- **Browser extensions:** an extension granted access to the site can "read details of the web pages the browser visits" ([Chrome, content scripts](https://developer.chrome.com/docs/extensions/develop/concepts/content-scripts)), and that includes a decrypted profile on screen.
- **Browser sync:** Chrome's sync help lists bookmarks, passwords, history and tabs, among others, as synced. Site storage is not on that list ([Chrome Help, sync](https://support.google.com/chrome/answer/165139?hl=en)). The on-device profile does not reach a cloud through browser sync. URLs do (see the next section).
- **The web host:** the host serves the JavaScript that reads the profile. A host that injects scripts, or a compromised build, can read it. This links to the hosting tickets (#11, #15).

## Moving a profile between devices and people

### Size of what has to move

We measured a **fictional** profile, not a prescribed format. It describes two people, with three accounts each, CPP/OAS settings, an employer-equity grant, a mortgage, six one-time costs and a lump sum, plus `schemaVersion` and `revision` metadata.

| Form | Size |
|---|---|
| Formatted JSON | 4,937 bytes |
| Minified JSON | 2,443 bytes |
| Raw-deflate compressed | 670 bytes |
| URL-safe base64 of that | 894 characters |
| Same, with a 16-byte salt, 12-byte IV and 16-byte tag for encryption | 952 characters |

Browsers can compress natively with `CompressionStream`. Its `deflate-raw` format is in Chrome 103, Firefox 113 and Safari 16.4 ([MDN browser-compat-data, `CompressionStream`](https://github.com/mdn/browser-compat-data/blob/main/api/CompressionStream.json)). Compress *before* encrypting, because ciphertext does not compress. Saved scenarios would add to the size, but probably not by an order of magnitude.

### Export and import files

**How it works.** For export, the page builds a `Blob` and triggers a download with `<a download>`, or uses `showSaveFilePicker` in Chromium. For import, the user picks the file with `<input type="file">`, which works in every browser, phones included. TiddlyWiki relies on exactly this download path as its default saver, because it works "on almost all desktop browsers, and many mobile browsers" ([TiddlyWiki, HTML5 saver](https://tiddlywiki.com/static/Saving%2520with%2520the%2520HTML5%2520saver.html)). It offers File System Access saving as an experimental option for Chromium ([TiddlyWiki source, File System Access saver](https://github.com/TiddlyWiki/TiddlyWiki5/blob/master/editions/tw5.com/tiddlers/saving/Saving%20on%20Browser%20with%20the%20File%20System%20Access%20API.tid)).

**On phones, the share sheet beats a download.** The Web Share API with files (`navigator.share({ files })`) hands the file to the OS share sheet: AirDrop, Messages, Signal, "Save to Files", Drive. It is in Safari 14+ (macOS and iOS), Chrome Android 76+ and Chrome desktop 128+, and not in Firefox desktop ([MDN browser-compat-data, `Navigator.share` / `canShare` files](https://github.com/mdn/browser-compat-data/blob/main/api/Navigator.json)).

**Flow 1, one person with several devices.** The person exports on the laptop, moves the file by AirDrop, a cloud folder or a message to themselves, and imports on the phone. Each move is manual, and a forgotten import leaves the phone stale. Without File System Access, each desktop save makes a new download, such as `profile (3).json`, and the user has to keep track of which file is newest.

**Flow 2, two people keeping it current.** The flow is the same, but between two people. Each export must be imported by the other before they edit, or one person's changes silently overwrite the other's. A revision number inside the file lets the app warn, for example: "this file is revision 12, but you have revision 14 with unsaved changes."

**Threat model.**

- **Device lost:** the exported file is as readable as any document on that device.
- **Sent to the wrong person:** the file is fully readable unless encrypted.
- **Where the file ends up:** in the Downloads folder, the cloud folder or the chat history it travelled through. Third-party guides report that Safari on iPhone saves downloads to iCloud Drive by default, which the user can change in Settings ([AppleInsider](https://appleinsider.com/inside/iphone/tips/how-to-change-download-location-for-safari-on-your-iphone); this is a third-party write-up, not Apple). Under Apple's standard data protection, iCloud Drive is encrypted "in transit & on server" with keys Apple holds. It is end-to-end encrypted only with Advanced Data Protection ([Apple, iCloud data security overview](https://support.apple.com/en-us/102651)).

### Copy-paste codes

**How it works.** The code is the compressed, optionally encrypted profile as URL-safe base64, about 1 KB for the fictional example. `navigator.clipboard.writeText` works in Chrome 66+, Firefox 63+ and Safari 13.1+. Firefox and Safari require a user gesture, and Chrome 107+ requires a gesture or the `clipboard-write` permission. Reading is less uniform: Chrome asks for the `clipboard-read` permission, and Firefox 125+ shows a paste prompt ([MDN browser-compat-data, `Clipboard`](https://github.com/mdn/browser-compat-data/blob/main/api/Clipboard.json)). A plain `<textarea>` the user pastes into avoids the read permission altogether.

**Flow 1, one person with several devices.** Copying works within one device. To cross devices, the code has to travel by message, email, a notes app or a synced clipboard, so in practice it is a file transfer in disguise. It is a little easier on phones, where saving files is clumsy.

**Flow 2, two people keeping it current.** One person pastes the code into a chat with the other. The conflict risks are the same as for files.

**Threat model.** The code lingers in several places:

- **Clipboard managers:** Windows clipboard history can sync "across your devices", tied to the Microsoft account ([Microsoft Support, Clipboard in Windows](https://support.microsoft.com/en-us/windows/clipboard-in-windows-c436501e-985d-1c8d-97ea-fe46ddf338c6)).
- **The message thread and the messaging provider's servers.**
- **The wrong chat:** pasting into the wrong conversation discloses the whole profile, unless the code is encrypted and the passphrase travels separately.

### URL fragments

**Why the host never sees it.** A link such as `https://planner.example/#p=<code>` carries the code in the fragment. HTTP's target URI "excludes the reference's fragment component, if any, since fragment identifiers are reserved for client-side processing" ([RFC 9110 §7.1](https://www.rfc-editor.org/rfc/rfc9110.html#section-7.1)). The Referrer Policy standard also strips the fragment before a URL is sent as `Referer` ([W3C Referrer Policy §8.4](https://w3c.github.io/webappsec-referrer-policy/#strip-url)). So neither the host nor a site linked from the page receives it. Chrome caps URLs at 2 MB ([Chromium, URL display guidelines](https://chromium.googlesource.com/chromium/src/+/main/docs/security/url_display_guidelines/url_display_guidelines.md)), far above 1 KB. Excalidraw relies on this property: "Anything that's added after the # doesn't get sent to the server, but is readable from the client-side JavaScript code" ([Excalidraw blog](https://plus.excalidraw.com/blog/end-to-end-encryption)).

**Flow 1, one person with several devices.** The person sends the link to themselves and taps it on the phone, and the page imports it. This is the smoothest hop to a phone. It is also how a phone receives a QR code.

**Flow 2, two people keeping it current.** One partner messages the link and the other taps it. The link is a snapshot, so the conflict risks match files and codes. Old links in the chat stay valid, and they reflect stale versions.

**Threat model.** The link stays in more places than a file does:

- **Local browser history:** browsers record visited URLs. Global history is not standardised, so whether the fragment is kept is observed behaviour, not a specified one.
- **Synced history, Chrome:** history syncs to the Google Account if the user has turned on "History and tabs". Unless the user sets a sync passphrase, Google can read it. With a passphrase, Google cannot read synced data, and "only web addresses that you enter in Chrome's address bar are synced" ([Chrome Help, sync and passphrase](https://support.google.com/chrome/answer/165139?hl=en)).
- **Synced history, Firefox:** Firefox Sync is end-to-end encrypted, and "Mozilla cannot decrypt this information" ([Mozilla Accounts privacy notice](https://www.mozilla.org/en-US/privacy/mozilla-accounts/)).
- **Synced history, Safari:** Safari History and Tabs in iCloud are end-to-end encrypted even under standard data protection. Safari bookmarks are not, unless Advanced Data Protection is on, so a *bookmarked* profile link would be readable by Apple ([Apple, iCloud data security overview](https://support.apple.com/en-us/102651)).
- **Wherever the link is pasted:** chat and email providers store the message text, link and all. Link-preview fetchers request the URL, but HTTP never sends them the fragment.
- **Pasted into the wrong place:** an unencrypted link is the whole profile. PrivateBin's warning applies directly: "If you publicly post the URL of a paste that is not password-protected, anyone can read it" ([PrivateBin](https://privatebin.info/)).
- **Mitigations:** (a) encrypt the payload with a passphrase that never travels in the link; (b) after reading the fragment, remove it from the address bar with `history.replaceState`. Whether that also scrubs global or synced history is unverified (see caveats).

### QR codes

**Capacity.** A QR code's capacity depends on its version (size) and its error-correction level. In binary (byte) mode, version 40 (177×177 modules) holds 2,953 bytes at level L and 2,331 at M. Version 25 holds 1,273 bytes at L and 997 at M ([Denso Wave, QR code versions 21–30](https://www.qrcode.com/en/about/versionPage/versionPage21_30.html), [31–40](https://www.qrcode.com/en/about/versionPage/versionPage31_40.html)). A link of about 1 KB therefore needs a dense code of roughly version 22 to 26. Fitting the fictional profile is fine. A profile with many scenarios might not fit.

**Two ways to use one:**

1. **The QR code holds a fragment link.** The phone's camera app opens it in the default browser, so it carries every caveat of fragment links on the phone, including history.
2. **The app scans the code itself.** This needs camera permission and a JavaScript decoder library. The built-in `BarcodeDetector` is only in Chrome Android, and in Chrome on macOS and ChromeOS. It is absent from Firefox, and behind a flag in Safari ([MDN browser-compat-data, `BarcodeDetector`](https://github.com/mdn/browser-compat-data/blob/main/api/BarcodeDetector.json)).

**Flow 1, one person with several devices.** A QR code is natural from desktop to phone and awkward in reverse.

**Flow 2, two people keeping it current.** It works when both people are in the same room, and is useless at a distance.

**Threat model.** The screen-to-camera hop crosses no network. Anyone who photographs the screen gets the profile, unless it is encrypted. If the code holds a link, the phone's browser history keeps it.

### Comparison of transfer methods

| Method | Works on | Leaves copies in | Good for | Breaks down when |
|---|---|---|---|---|
| File export/import | every browser; share sheet on phones | Downloads, cloud folders, chat attachments | backups; first copy to a new device | many devices; desktop saves pile up as new files |
| Copy-paste code | every browser | clipboard history (possibly cloud-synced), chats | a quick hop between two people | crossing devices still needs a channel |
| URL fragment link | every browser | browser history, synced history, chat servers, bookmarks | the smoothest hop to a phone | pasted in the wrong place unencrypted; stale links linger |
| QR code | desktop → phone camera | phone browser history, photos | same-room hop with no network | large profiles; phone → desktop |

## Encryption

### What Web Crypto offers

**Availability.** The Web Cryptography API (`crypto.subtle`) is available only in secure contexts: HTTPS, or localhost ([Web Crypto, `[SecureContext]`](https://w3c.github.io/webcrypto/)). `deriveKey` with PBKDF2 is in Chrome 41, Firefox 34 and Safari 11 ([MDN browser-compat-data, `SubtleCrypto`](https://github.com/mdn/browser-compat-data/blob/main/api/SubtleCrypto.json)). MDN documents the standard recipe, "PBKDF2: derive AES key from password", then encrypting with AES-GCM ([MDN, `deriveKey`](https://developer.mozilla.org/en-US/docs/Web/API/SubtleCrypto/deriveKey)).

**Building blocks:**

- **Key derivation function (KDF):** this turns a passphrase into a key. Web Crypto's only password-suitable KDF is PBKDF2. It has no Argon2id or scrypt ([Web Crypto](https://w3c.github.io/webcrypto/)).
- **OWASP's guidance:** OWASP prefers Argon2id (minimum 19 MiB memory, 2 iterations), then scrypt. It advises PBKDF2 "with a work factor of 600,000 or more" and HMAC-SHA-256 where FIPS compliance is needed ([OWASP Password Storage Cheat Sheet](https://cheatsheetseries.owasp.org/cheatsheets/Password_Storage_Cheat_Sheet.html)). Argon2id in the browser means shipping a WebAssembly library. PBKDF2 needs no dependency, but it is cheaper for an attacker with GPUs to guess against.
- **AES-GCM and its IV:** AES-GCM encrypts and authenticates, so a tampered or wrong-passphrase payload fails to decrypt rather than yielding garbage. The IV (initialisation vector) "must be unique for every encryption operation carried out with a given key… never reuse an IV with the same key". A random 96-bit IV is recommended, and it can travel in the clear ([MDN, `AesGcmParams`](https://developer.mozilla.org/en-US/docs/Web/API/AesGcmParams)).
- **A self-describing envelope:** a common layout is `format version | KDF parameters | salt | IV | ciphertext`. A random salt per passphrase defeats precomputed tables, and storing the KDF parameters lets the iteration count rise later without breaking old files.

### What encryption protects

Encryption protects every copy that lives **outside the running app**: exported files in Downloads or a cloud folder, codes in chat threads and clipboard histories, fragment links in synced history, bookmarks and email, and QR photos. For each of those, a reader needs the passphrase too. Two partners can keep a shared encrypted file in a cloud folder that the provider cannot read. This is the model KeeWeb uses for KeePass files ([KeeWeb README](https://github.com/keeweb/keeweb)).

### What it does not protect

The Web Crypto spec is direct about these limits.

- **The page's own code.** "Applications that use these APIs will have full access to the decrypted message" ([Web Crypto §6.3](https://w3c.github.io/webcrypto/)). Injected script "may allow for the exfiltration of keys or data" ([Web Crypto §6.2](https://w3c.github.io/webcrypto/)). The host serving the site, any script it injects, a compromised build, and a malicious npm dependency all see the profile in the clear. PrivateBin says the same: "you have to trust the server administrator not to inject any malicious code" ([PrivateBin](https://privatebin.info/)). Content Security Policy and HTTPS reduce the risk, but they do not remove trust in the code.
- **A compromised or unlocked device.** Malware, a browser extension with site access, or someone at the keyboard sees what the app sees. Keys held by the browser may sit on disk unencrypted, and are not guaranteed to be wiped after use ([Web Crypto §6.2](https://w3c.github.io/webcrypto/)).
- **Weak passphrases.** Anyone holding the ciphertext can guess offline, without limit. The KDF slows guessing but cannot rescue a short or reused passphrase.
- **A forgotten passphrase.** There is no recovery. Actual Budget warns the same: "you will not be able to recover your data if you forget your encryption password" ([Actual Budget, sync docs](https://actualbudget.org/docs/getting-started/sync/)).
- **Getting the passphrase to the partner.** The two people share one passphrase. It must travel separately from the ciphertext, and a password manager both people use is the usual answer.
- **Metadata.** The size of the ciphertext and the fact that a profile exists are not hidden.

### Encrypting the on-device copy too

This choice is separate from encrypting exports. Encrypting the IndexedDB copy means entering a passphrase each session. Alternatively, the app can store a non-extractable `CryptoKey` in IndexedDB, which spares the prompt but offers little against someone with the unlocked device, since the same origin can use the key ([Web Crypto §6.2](https://w3c.github.io/webcrypto/)). Against a lost, locked device, OS disk encryption already does most of the work. Against the browser clearing data, encryption does nothing.

## Sync without a server of our own

### Fixed points that decide this

No backend, no accounts, no telemetry, $0 a month, and the profile never reaches a server the project runs. The options below differ in whether the project needs a developer registration with a third party, and in whose servers hold a copy.

### Option A: a shared file in a cloud folder the household already uses

**How it works.** The profile is a single file, ideally encrypted, in a Dropbox, Google Drive, OneDrive or iCloud Drive folder that the household's own desktop and phone apps already sync. The planner never talks to the cloud provider. It reads and writes a local file, and the provider's client does the syncing.

- **Desktop Chromium:** open the file once with `showOpenFilePicker`, keep the handle in IndexedDB, and on later visits write back in place, with Chrome 122+'s "Allow on every visit" ([Chrome, persistent permissions](https://developer.chrome.com/blog/persistent-permissions-for-the-file-system-access-api)). This is the one smooth path.
- **Desktop Firefox and Safari:** load through the file picker. Saving means a download that the user moves into the folder over the old file.
- **Phones:** the file picker can open from the Files or Drive providers. Saving back goes through the share sheet ("Save to Files", Drive), or through File System Access on Chrome Android 132+ ([MDN browser-compat-data, `Window.showSaveFilePicker`](https://github.com/mdn/browser-compat-data/blob/main/api/Window.json)). Whether that writes into a cloud provider's file in place is untested.

**Flow 1, one person with several devices.** On desktop Chromium it is close to automatic. On every other browser and on phones, every save is a manual step, and forgetting one forks the data.

**Flow 2, two people keeping it current.** The folder is shared between their two cloud accounts, or they use one family account. When both save around the same time, Dropbox keeps both and names the later one a "conflicted copy". Dropbox also lists "someone edits a file offline while someone else edits the same file", and a file left open with auto-save, as causes ([Dropbox Help, conflicted copy](https://help.dropbox.com/organize/conflicted-copy)). The local-first essay calls this out: on Dropbox, "the user must merge the changes manually" ([Ink & Switch, Local-first software, 2019](https://www.inkandswitch.com/essay/local-first/)). The app can at least notice a stale file through a revision check.

**Threat model.**

- **The cloud provider and anyone who takes over either account** can read an unencrypted file. iCloud Drive is not end-to-end encrypted under standard data protection ([Apple, iCloud data security overview](https://support.apple.com/en-us/102651)).
- **Every device that syncs the folder** holds a copy.
- **A sharing link created by mistake** exposes the file.
- **Encrypting the file** reduces all of these to "whoever has the passphrase".

**Fit with the fixed points.** It fits. The project registers nothing, and no project server is involved.

### Option B: the browser calls the household's cloud storage API directly

The page signs the user in to their own cloud account with OAuth and reads and writes the file through the provider's API. Data lives in the household's account, never on a project server.

**Google Drive.**

- **Sign-in:** Google Identity Services' browser token model uses the OAuth implicit grant. Access tokens are short-lived, and "a new one must be obtained by calling `requestAccessToken()` from a user-driven event". Refresh tokens need a backend ([Google, token model](https://developers.google.com/identity/oauth2/web/guides/use-token-model)). Expect a Google pop-up periodically.
- **Scopes:** `drive.file` and `drive.appdata` are classed as non-sensitive, needing only basic verification. `drive.file` reaches only files the app created, or files the user opened with the app through the Google Picker ([Google, Drive API scopes](https://developers.google.com/workspace/drive/api/guides/api-specific-auth)). The unverified-app warning and its 100-user cap apply to apps requesting sensitive or restricted scopes ([Google Cloud Help, unverified apps](https://support.google.com/cloud/answer/7454865?hl=en)).
- **Two people:** the hidden app data folder "can't" be shared ([Google, appDataFolder](https://developers.google.com/workspace/drive/api/guides/appdata)), so it suits a single Google account only. With `drive.file`, one partner shares the file to the other's account, and the other opens it once through the Picker.

**Dropbox.**

- **Sign-in:** single-page apps use OAuth with PKCE (Proof Key for Code Exchange), because they cannot keep a client secret ([Dropbox, OAuth guide](https://developers.dropbox.com/oauth-guide)).
- **User limits:** a new app is in development status. It can link up to 500 users, though once it links 50 it has two weeks to apply for production status ([Dropbox, developer guide](https://www.dropbox.com/developers/reference/developer-guide)).
- **Access:** access is either a dedicated App folder or Full Dropbox. The pre-built Chooser and Saver components grant access only to what the user picks, and need no production approval ([Dropbox, developer guide](https://www.dropbox.com/developers/reference/developer-guide)).

**OneDrive.** OneDrive (Microsoft Graph) offers a comparable model, but I did not check it against primary sources (see caveats).

**Flow 1, one person with several devices.** It is automatic on every browser, phones included, once signed in. This is the main gain over Option A.

**Flow 2, two people keeping it current.** It works if the file is shared between accounts. The API's file revision or ETag lets the app refuse a stale overwrite and offer a merge, which is better than a silent conflicted copy.

**Threat model.**

- **The cloud provider:** it can read an unencrypted file, the same as Option A.
- **A captured sign-in token:** anyone holding one can read the file during the token's lifetime.
- **The provider's SDK:** the page loads the provider's script, which runs with full access to the decrypted profile. That is a new third party inside the app's trust boundary.

**Fit with the fixed points.** This is arguable. There is no project server, and the hosting cost stays $0. But the project must hold a developer account and OAuth client registration with Google or Dropbox, the user signs in to a third party from the page, and the page loads that third party's code. "No accounts" probably meant no accounts for the planner. Whether a developer registration counts is for the decision ticket.

### Options that do not fit, or barely help

- **iCloud through CloudKit JS:** Apple lists CloudKit among the benefits of the Apple Developer Program, which costs 99 USD per membership year ([Apple Developer Program](https://developer.apple.com/programs/whats-included/)). That fails the $0 rule.
- **Peer-to-peer over WebRTC:** a connection needs a signaling channel. WebRTC "doesn't specify a transport mechanism", so it could even be copy-paste ([MDN, WebRTC signaling](https://developer.mozilla.org/en-US/docs/Web/API/WebRTC_API/Signaling_and_video_calling)). Both devices must also be online at once. In practice it is a more complex copy-paste code, and connections across networks may need third-party relay servers.
- **remoteStorage:** this is an open protocol in which the user picks a storage provider and connects through WebFinger and OAuth. It is still an Internet-Draft, draft-dejong-remotestorage-27 ([IETF Datatracker](https://datatracker.ietf.org/doc/draft-dejong-remotestorage/)). It fits the fixed points in principle, but it depends on the household having, or running, a provider.
- **Browser sync:** it does not carry site storage (see the threat model under browser storage).

### When both people edit

Every option above moves *whole files*, so the default outcome is last-writer-wins: the later save replaces the earlier one. Ways to handle it, from cheapest to costliest:

1. **Detect.** The profile carries a `revision` number, and each saved copy records the revision it was edited from. On load or save, a mismatch means the copies diverged. The app shows both and lets a person choose. With Option B, the provider's revision ID does the same job.
2. **Merge field by field.** Keep the last common version, then do a three-way merge per field. It is automatic when the two people touched different fields, and it asks when they touched the same one. A profile is a small tree of named fields, so this is tractable, but the app has to write it.
3. **Use a CRDT.** A conflict-free replicated data type merges any two diverged copies automatically. Automerge ships CRDTs, a compact format and a sync protocol, compiled from Rust to WebAssembly ([Automerge README](https://github.com/automerge/automerge)). Each copy then holds edit history as well as current values. It is robust, but it is a heavy dependency, and it changes the file format from plain JSON.

## Versioning

**The problem.** The profile's shape will change as v1 grows: new fields, renamed fields, split structures. Old copies keep arriving from IndexedDB, from export files, from links in chat histories, and from a partner's device running an older cached version of the app.

**The pattern prior art uses:**

- **A version number in every persisted copy.** Excalidraw's file format carries `type`, `version` and `source` ([Excalidraw, JSON schema](https://docs.excalidraw.com/docs/codebase/json-schema)). Zustand's persist middleware stores a `version` and calls a `migrate(persistedState, version)` function that "must return a state that is compliant to the latest version". Without one, "if the version in the storage does not match the version in the code, the stored value won't be used" ([Zustand, persisting store data](https://github.com/pmndrs/zustand/blob/main/docs/reference/integrations/persisting-store-data.md)). A planner on that default would silently drop a household's profile on upgrade.
- **Separate versions for separate layers:**
  - the IndexedDB *database* version, which governs object stores and indexes through `upgradeneeded` ([MDN](https://developer.mozilla.org/en-US/docs/Web/API/IDBOpenDBRequest/upgradeneeded_event); Dexie wraps the same idea in `db.version(n)` ([Dexie](https://dexie.org/docs/Tutorial/Design)));
  - the *profile schema* version;
  - the *envelope* version, which covers compression and encryption parameters.
  Each can change independently.
- **A chain of small migrations.** Write one pure function per step, from version n to n+1, and run them in sequence on load and on import. A file several versions old then passes through each step. Fictional fixture profiles at each historical version make the chain testable.
- **Forward compatibility.** An older app opening a newer file should refuse it, or open it read-only with a "reload to update" message, rather than drop fields it does not know and write the result back. That matters most for Option A or B with two people, where one partner's stale browser tab could otherwise overwrite the other's newer data.
- **Validation on import.** A pasted code, link or file comes from outside the app. Validate it against the schema after migration, and before it replaces the stored profile.

## Prior art

| Tool | On device | Moving and sharing | Encryption | Sync and conflicts |
|---|---|---|---|---|
| **Excalidraw** (web whiteboard) | browser storage; `.excalidraw` JSON files with `version` | links of the form `#json=<id>,<key>`: the server stores an encrypted blob, and the key lives in the fragment | AES-GCM via Web Crypto; "the server cannot see" the key | collaboration uses its own server; not backend-free |
| **PrivateBin** (paste service) | none | link with the key in the fragment | 256-bit AES in the browser; "zero knowledge" server | n/a; warns that you must trust the served code |
| **KeeWeb** (KeePass-compatible password manager) | "a single HTML file" with an optional service worker | opens a local file, or files on Dropbox, Google Drive and OneDrive | KeePass file format (encrypted at rest) | file-level, through the cloud provider; last release v1.18.7 in July 2021 |
| **TiddlyWiki** (single-file notebook) | the HTML file itself | the default saver downloads a new file each time; an experimental Chromium saver writes in place with File System Access | none built in | none built in |
| **Actual Budget** (budgeting) | local data on each device, unencrypted | sync through a server the user hosts | optional end-to-end encryption with a second password; unrecoverable if forgotten | changes pass through the user's server; not backend-free |

Sources: [Excalidraw blog, 2020-03-21](https://plus.excalidraw.com/blog/end-to-end-encryption); [Excalidraw JSON schema](https://docs.excalidraw.com/docs/codebase/json-schema); [PrivateBin](https://privatebin.info/); [KeeWeb README](https://github.com/keeweb/keeweb) and [releases](https://github.com/keeweb/keeweb/releases); [TiddlyWiki, HTML5 saver](https://tiddlywiki.com/static/Saving%2520with%2520the%2520HTML5%2520saver.html); [Actual Budget, sync](https://actualbudget.org/docs/getting-started/sync/).

**KeeWeb is the closest analogue:** a static page, an encrypted single file, the user's own cloud storage, and no backend. Its status, with no release since 2021, is a reminder that direct cloud integrations (Option B) need upkeep as the providers' APIs change.

The 2019 Ink & Switch essay on local-first software frames the trade-offs. It covers file-based sharing through Dropbox-style services, with conflicted copies merged by hand, and CRDTs as the long-term answer ([Ink & Switch, Local-first software](https://www.inkandswitch.com/essay/local-first/)).

Retirement planners specifically are covered by ticket #7. I did not survey how they store inputs.

## Open questions and caveats

- **Firefox private browsing:** IndexedDB is supported there now, per the meta bug fixed in March 2024, but I could not pin the first release that enabled it by default. I did not confirm OPFS support in Firefox or Safari private windows.
- **Safari private browsing:** I found no current WebKit statement on its storage behaviour or quota.
- **iOS Home Screen apps:** I found no current Apple or WebKit page saying whether a Home Screen web app shares storage with Safari tabs of the same site. If they are separate, a profile entered in Safari would not appear in the installed app. This needs testing on a device.
- **Safari's `persist()` heuristics:** WebKit's description dates from 2023 and gives only one example (Home Screen web apps). Chrome's heuristics doc dates from 2020.
- **Scrubbing a fragment from history:** `history.replaceState` changes the current session-history entry. Whether it removes the original URL from global history, autocomplete or synced history in each browser is unverified.
- **Other paths that report URLs:** I did not check whether features such as Chrome's Enhanced Safe Browsing send full URLs, fragment included, to the vendor.
- **iOS Safari's download location:** the default iCloud Drive location rests on third-party write-ups, not on an Apple page I could load.
- **OneDrive and Microsoft Graph:** these were not checked against primary sources for browser-only sign-in, scopes or sharing between personal accounts.
- **File System Access on Android Chrome (132+):** MDN marks it experimental. How it behaves with files from cloud providers (Drive, Dropbox) is untested.
- **Dense QR codes:** I did not test how reliably codes of version 22 or higher scan from a laptop screen.
- **Size measurement:** this is from one fictional profile without scenarios. A profile with several saved scenarios will be larger. Measure again once the shape is known.
- **Interplay with hosting (#11, #15):**
  - Whoever serves the page can read the profile, encrypted or not, so a host that injects analytics or other scripts is inside the trust boundary.
  - The storage origin is the host and port, so a shared hosting domain shares storage, and a custom domain changes the origin.
  - Moving the site to a new origin later strands every on-device profile unless people export first.

## Sources

Checked 2026-11-10 and 2026-11-11. Dates in brackets are the page's own published, updated or modified date, where it shows one.

Specifications and standards

- W3C, Web Cryptography API, Editor's Draft [22 Oct 2026]: https://w3c.github.io/webcrypto/
- IETF, RFC 9110 HTTP Semantics, §7.1: https://www.rfc-editor.org/rfc/rfc9110.html#section-7.1
- W3C, Referrer Policy, §8.4 "Strip url for use as a referrer": https://w3c.github.io/webappsec-referrer-policy/#strip-url
- WHATWG, Storage Standard: https://storage.spec.whatwg.org/
- IETF, draft-dejong-remotestorage-27: https://datatracker.ietf.org/doc/draft-dejong-remotestorage/
- Denso Wave (QR code inventor), version capacity tables: https://www.qrcode.com/en/about/versionPage/versionPage21_30.html and https://www.qrcode.com/en/about/versionPage/versionPage31_40.html

MDN

- Storage quotas and eviction criteria [modified 5 Jan 2026]: https://developer.mozilla.org/en-US/docs/Web/API/Storage_API/Storage_quotas_and_eviction_criteria
- Origin private file system: https://developer.mozilla.org/en-US/docs/Web/API/File_System_API/Origin_private_file_system
- SubtleCrypto.deriveKey: https://developer.mozilla.org/en-US/docs/Web/API/SubtleCrypto/deriveKey
- AesGcmParams: https://developer.mozilla.org/en-US/docs/Web/API/AesGcmParams
- IDBOpenDBRequest upgradeneeded event: https://developer.mozilla.org/en-US/docs/Web/API/IDBOpenDBRequest/upgradeneeded_event
- WebRTC signaling and video calling: https://developer.mozilla.org/en-US/docs/Web/API/WebRTC_API/Signaling_and_video_calling
- browser-compat-data (support versions, read from the `main` branch on 2026-11-11): https://github.com/mdn/browser-compat-data ; files api/Window.json, api/StorageManager.json, api/Navigator.json, api/CompressionStream.json, api/Clipboard.json, api/SubtleCrypto.json, api/BarcodeDetector.json

Browser vendors

- WebKit, Updates to Storage Policy [10 Aug 2023]: https://webkit.org/blog/14403/updates-to-storage-policy/
- WebKit, Full Third-Party Cookie Blocking and More [24 Mar 2020]: https://webkit.org/blog/10218/full-third-party-cookie-blocking-and-more/
- WebKit standards position on File System Access (#28): https://github.com/WebKit/standards-positions/issues/28
- Mozilla standards position on File System Access (#154): https://github.com/mozilla/standards-positions/issues/154
- Mozilla Bugzilla 1639542, IndexedDB in Private Browsing [resolved 4 Mar 2024]: https://bugzilla.mozilla.org/show_bug.cgi?id=1639542
- Mozilla Accounts privacy notice [updated 10 Aug 2026]: https://www.mozilla.org/en-US/privacy/mozilla-accounts/
- web.dev (Chrome team), Storage for the web [updated 23 Sep 2024]: https://web.dev/articles/storage-for-the-web
- web.dev (Chrome team), Persistent storage [updated 12 May 2020]: https://web.dev/articles/persistent-storage
- Chrome for Developers, File System Access API [published 19 Aug 2024]: https://developer.chrome.com/docs/capabilities/web-apis/file-system-access
- Chrome for Developers, Persistent permissions for the File System Access API: https://developer.chrome.com/blog/persistent-permissions-for-the-file-system-access-api
- Chrome for Developers, Content scripts: https://developer.chrome.com/docs/extensions/develop/concepts/content-scripts
- Chromium, URL display guidelines (URL length): https://chromium.googlesource.com/chromium/src/+/main/docs/security/url_display_guidelines/url_display_guidelines.md
- Google Chrome Help, sync and passphrase: https://support.google.com/chrome/answer/165139?hl=en
- Apple, iCloud data security overview [published 5 Jan 2026]: https://support.apple.com/en-us/102651
- Microsoft Support, Clipboard in Windows: https://support.microsoft.com/en-us/windows/clipboard-in-windows-c436501e-985d-1c8d-97ea-fe46ddf338c6

Cloud providers

- Google, Choose Drive API scopes: https://developers.google.com/workspace/drive/api/guides/api-specific-auth
- Google, Store application-specific data (appDataFolder): https://developers.google.com/workspace/drive/api/guides/appdata
- Google Identity Services, token model: https://developers.google.com/identity/oauth2/web/guides/use-token-model
- Google Cloud Help, Unverified apps: https://support.google.com/cloud/answer/7454865?hl=en
- Dropbox, Developer guide: https://www.dropbox.com/developers/reference/developer-guide
- Dropbox, OAuth guide: https://developers.dropbox.com/oauth-guide
- Dropbox Help, conflicted copy: https://help.dropbox.com/organize/conflicted-copy
- Apple Developer Program, what's included and pricing: https://developer.apple.com/programs/whats-included/

Prior art (each tool's own docs or source)

- Excalidraw, End-to-End Encryption in the Browser [21 Mar 2020]: https://plus.excalidraw.com/blog/end-to-end-encryption
- Excalidraw, JSON schema: https://docs.excalidraw.com/docs/codebase/json-schema
- PrivateBin: https://privatebin.info/
- KeeWeb README and releases: https://github.com/keeweb/keeweb , https://github.com/keeweb/keeweb/releases
- TiddlyWiki, Saving with the HTML5 saver: https://tiddlywiki.com/static/Saving%2520with%2520the%2520HTML5%2520saver.html
- TiddlyWiki source, File System Access saver: https://github.com/TiddlyWiki/TiddlyWiki5/blob/master/editions/tw5.com/tiddlers/saving/Saving%20on%20Browser%20with%20the%20File%20System%20Access%20API.tid
- Actual Budget, Syncing data and end-to-end encryption: https://actualbudget.org/docs/getting-started/sync/
- Automerge README: https://github.com/automerge/automerge
- Zustand, Persisting store data: https://github.com/pmndrs/zustand/blob/main/docs/reference/integrations/persisting-store-data.md
- Dexie, Design (database versioning): https://dexie.org/docs/Tutorial/Design
- Ink & Switch, Local-first software [April 2019]: https://www.inkandswitch.com/essay/local-first/

Other

- OWASP Password Storage Cheat Sheet: https://cheatsheetseries.owasp.org/cheatsheets/Password_Storage_Cheat_Sheet.html
- AppleInsider, change Safari download location on iPhone (third-party; cited only for the iOS default download location): https://appleinsider.com/inside/iphone/tips/how-to-change-download-location-for-safari-on-your-iphone
