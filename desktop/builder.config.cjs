// How the installers are made. Names and settings come from app.json.
const settings = require("./app.json");

// The version comes from the release tag on GitHub, so v1.2.0 makes version 1.2.0.
const tag = /^v?(\d+\.\d+\.\d+)$/.exec(process.env.GITHUB_REF_NAME || "");

module.exports = {
  appId: settings.id,
  productName: settings.name,
  extraMetadata: tag ? { version: tag[1] } : {},
  directories: { output: "release", buildResources: "." },
  files: ["main.cjs", "app.json", "icon.png", "web/**/*"],
  electronLanguages: ["en-US", "en"],
  publish: null,
  win: { target: [{ target: "nsis", arch: ["x64"] }], icon: "icon.png" },
  nsis: { artifactName: `${settings.file}-Windows.exe` },
  mac: {
    target: [{ target: "dmg", arch: ["universal"] }],
    icon: "icon.png",
    category: settings.category,
    artifactName: `${settings.file}-Mac.dmg`,
    // Without a paid Apple certificate, the app gets a basic local signature so it can run at all.
    identity: "-",
    hardenedRuntime: false,
    extendInfo: settings.camera ? { NSCameraUsageDescription: "The camera takes your photos. They stay on this computer." } : {},
  },
  linux: { target: "dir", icon: "icon.png", category: "Graphics" },
};
