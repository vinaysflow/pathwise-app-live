# iOS & Android App Store + TestFlight Guide

**App:** MyPathWiz  
**Bundle ID (iOS):** `com.mypathwiz.app`  
**Current status:** Capacitor native projects are set up; App Store / Play Store submission and TestFlight are **not yet done** (no prior TestFlight or store submission documented in this repo).

---

## Where things stand

### Done
- **Capacitor** configured (`capacitor.config.ts`, `appId: com.mypathwiz.app`, `appName: MyPathWiz`).
- **iOS project** in `ios/App/`: Xcode project, Info.plist (display name, ATT, URL scheme), icons, splash, iOS 15+.
- **Android project** in `android/`.
- **Scripts:** `npm run cap:build`, `npm run cap:open:ios`, `npm run cap:open:android`.

### Not done (no prior steps in repo)
- TestFlight setup and first upload.
- App Store Connect app / metadata.
- Google Play Console app / first upload.
- Store listing assets (screenshots, descriptions, privacy policy URL).

---

## TestFlight testing (iOS)

### Prerequisites
- **Apple Developer account** ($99/year): [developer.apple.com](https://developer.apple.com).
- **Mac** with Xcode (from Mac App Store).
- **App Store Connect** access for your team.

### 1. Create the app in App Store Connect
1. Go to [App Store Connect](https://appstoreconnect.apple.com) → **My Apps** → **+** → **New App**.
2. **Platform:** iOS.  
3. **Name:** MyPathWiz.  
4. **Primary Language:** e.g. English (U.S.).  
5. **Bundle ID:** Select or create `com.mypathwiz.app` (must match `ios/App/App.xcodeproj` and `capacitor.config.ts`).  
6. **SKU:** e.g. `mypathwiz-001`.  
7. **User Access:** Full Access (or appropriate role).  
8. Create the app.

### 2. Build and archive in Xcode
```bash
cd /Users/vinaytripathi/Documents/MyPathWiz/pathwise-app

# Build web assets and copy into native projects
npm run cap:build

# Open iOS project in Xcode
npm run cap:open:ios
```

In Xcode:
1. Select the **App** target.
2. **Signing & Capabilities:** Choose your Team; ensure **Automatically manage signing** is on (or set provisioning profile for distribution).
3. **Product** → **Destination:** “Any iOS Device (arm64)” (not a simulator).
4. **Product** → **Archive**.
5. When the Organizer appears, select the new archive → **Distribute App** → **App Store Connect** → **Upload** → follow the prompts (e.g. upload symbols, manage version and build number if needed).

### 3. Enable TestFlight and add testers
1. In App Store Connect, open **MyPathWiz** → **TestFlight**.
2. Wait for the build to finish processing (often 5–30 minutes). You’ll get an email when it’s ready.
3. **Internal testing (up to 100):**
   - **TestFlight** → **Internal Testing** → create a group (e.g. “Internal”) and add team members by email. They get an invite to install via TestFlight.
4. **External testing (up to 10,000):**
   - **TestFlight** → **External Testing** → **+** to create a group.
   - Add the build; submit for **Beta App Review** (required first time). After approval, add testers by email or public link.

### 4. Testers install the app
- Testers open the **TestFlight** app on iPhone, sign in with the Apple ID you invited, and install **MyPathWiz**.

### 5. Next builds (iterating)
- Bump **CURRENT_PROJECT_VERSION** in Xcode (or **Version** in Capacitor/package if you sync it) for each new build.
- Run `npm run cap:build` then in Xcode: **Product** → **Archive** → **Distribute App** → **Upload**. New build appears in TestFlight after processing.

---

## Android: internal testing (Google Play)

### Prerequisites
- **Google Play Developer account** (one-time fee).
- **Android App Bundle (AAB)** for uploads (required for Play Store).

### 1. Create the app in Play Console
1. [Play Console](https://play.google.com/console) → **Create app** (name: MyPathWiz, default language, etc.).
2. Complete **App content** (e.g. privacy policy, ads declaration if you use ads).

### 2. Build AAB and upload
```bash
cd /Users/vinaytripathi/Documents/MyPathWiz/pathwise-app
npm run cap:build
npm run cap:open:android
```

In Android Studio:
1. **Build** → **Generate Signed Bundle / APK** → **Android App Bundle** → create or use a keystore (keep it safe and backed up).
2. Build release AAB, then in Play Console: **Release** → **Testing** → **Internal testing** → **Create new release** → upload the `.aab` and roll out to internal testers.

(For the first time you may need to complete “App signing by Google Play” and other setup steps in Play Console.)

---

## Quick reference: useful commands

| Task              | Command                    |
|-------------------|----------------------------|
| Build web + sync  | `npm run cap:build`        |
| Open iOS in Xcode | `npm run cap:open:ios`     |
| Open Android      | `npm run cap:open:android` |
| Sync only         | `npm run cap:sync`         |

---

## Checklist before first TestFlight upload

- [ ] Apple Developer account active.
- [ ] App created in App Store Connect with bundle ID `com.mypathwiz.app`.
- [ ] Run `npm run cap:build` and open `ios/App` in Xcode.
- [ ] Signing set for your team; destination “Any iOS Device”; Archive succeeds.
- [ ] Upload from Organizer to App Store Connect.
- [ ] After processing, add internal testers in TestFlight and install via TestFlight app.

Once you’ve done the first TestFlight upload, you can note “First build uploaded on [date]” and any build numbers here for reference.
