# Build LifeTrack APK using only a phone

This project uses Expo SDK 54. You can build an installable Android APK in Expo's cloud using a browser-based development environment such as GitHub Codespaces.

## 1. Upload this project ZIP to a new GitHub repository
- Create a GitHub account or sign in.
- Create a new repository (Private is recommended).
- Upload `LifeTrack-Source-Code.zip` to the repository using the GitHub website.

## 2. Open GitHub Codespaces
- Open the repository in GitHub.
- Choose Code > Codespaces > Create codespace on main.
- In the terminal, run:

```bash
unzip LifeTrack-Source-Code.zip
cd lifetrack
npm install
npx eas-cli login
npx eas-cli build:configure
```

If `build:configure` asks to create/link an Expo project, confirm. Keep the existing `eas.json` preview profile.

## 3. Build the APK
Run:

```bash
npx eas-cli build --platform android --profile preview
```

If prompted to create an Android keystore, choose Yes. Wait for the cloud build to finish.

## 4. Install on Android
- Open the build URL printed in the terminal or the build details page on expo.dev.
- Download the `.apk` file on your Android phone.
- Open it from Downloads and approve the Android install prompt if shown.

Notes:
- EAS cloud builds require an Expo account and internet access. GitHub Codespaces has usage quotas; check the billing notice before creating it.
- The APK is for Android. iOS installation is a separate process and generally requires Apple device registration or App Store/TestFlight distribution.
