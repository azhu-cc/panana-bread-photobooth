# Panana Bread Photobooth, the desktop app

This folder wraps the finished website in a Windows and Mac app. The website doesn't depend on it, and it isn't published with the site.

## Make the downloads

1. On GitHub, open **Releases > Create a new release**.
2. Add a new tag such as `v1.0.0` and press **Publish release**.
3. Wait for the **Desktop app** run in the **Actions** tab to finish. `Photobooth-Windows.exe` and `Photobooth-Mac.dmg` then show up on the release.

These links always give the newest version. Change `photobooth` if your repo has another name:

- `https://github.com/azhu-cc/photobooth/releases/latest/download/Photobooth-Windows.exe`
- `https://github.com/azhu-cc/photobooth/releases/latest/download/Photobooth-Mac.dmg`

People can only download from a public repo.

For the next version, push your changes and publish a release with a higher number. The app doesn't update itself.

## The first time someone opens it

The app isn't signed with a paid certificate, so both systems warn about it.

- **Windows:** choose **More info > Run anyway**.
- **Mac:** try to open it once, then go to **System Settings > Privacy & Security** and choose **Open Anyway**.

## Open it straight from the code

Anyone who downloads this repo can open the app without a release. They need [Node.js](https://nodejs.org) 22 or newer, and the first start takes a few minutes.

- **Windows:** double-click `open-app.bat` in the main folder. If Windows warns about it, choose **More info > Run anyway**.
- **Mac or Linux:** open a terminal in the main folder and run `bash open-app.command`.

## Change things

| What | Where |
|---|---|
| Name, window size, camera | `app.json` |
| Icon | `icon.png`, 1024 x 1024 |
| How the window behaves | `main.cjs` |
| How the installers are made | `builder.config.cjs` |

Don't change `id` in `app.json` after people have installed the app, or it will count as a different app.

Everything works offline.
