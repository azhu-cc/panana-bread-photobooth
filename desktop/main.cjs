// The desktop app: one window that shows the website from the files packed inside it.
// Nothing here changes the website. Name, size and camera use are set in app.json.
const { app, BrowserWindow, Menu, dialog, net, protocol, session, shell, systemPreferences } = require("electron");
const path = require("node:path");
const { pathToFileURL } = require("node:url");
const settings = require("./app.json");

const WEB = path.join(__dirname, "web");
const HOME = "app://site/";
let win = null;

// A private address for the packed files. The camera and saved work need a secure address, which file:// is not.
protocol.registerSchemesAsPrivileged([
  { scheme: "app", privileges: { standard: true, secure: true, supportFetchAPI: true, stream: true } },
]);

const isOurs = (url) => typeof url === "string" && url.startsWith(HOME);
const openOutside = (url) => {
  if (/^(https?|mailto):/i.test(url)) shell.openExternal(url);
};

function serve(request) {
  let name;
  try {
    name = decodeURIComponent(new URL(request.url).pathname);
  } catch {
    return new Response("Bad address", { status: 400 });
  }
  if (name.endsWith("/")) name += "index.html";
  const file = path.join(WEB, name);
  if (!file.startsWith(WEB + path.sep)) return new Response("Not found", { status: 404 });
  return net.fetch(pathToFileURL(file).toString()).catch(() => new Response("Not found", { status: 404 }));
}

// Only the camera, only for our own page, and only in apps that use it.
function setPermissions() {
  const ses = session.defaultSession;
  const quiet = ["clipboard-sanitized-write", "fullscreen"];
  ses.setPermissionCheckHandler((_contents, name, origin, details) => {
    if (!isOurs(origin.endsWith("/") ? origin : origin + "/")) return false;
    if (name === "media") return settings.camera && details.mediaType !== "audio";
    return quiet.includes(name);
  });
  ses.setPermissionRequestHandler(async (contents, name, answer, details) => {
    if (!isOurs(contents.getURL())) return answer(false);
    if (name !== "media") return answer(quiet.includes(name));
    if (!settings.camera || (details.mediaTypes || []).includes("audio")) return answer(false);
    answer(process.platform === "darwin" ? await systemPreferences.askForMediaAccess("camera") : true);
  });
}

function createWindow() {
  win = new BrowserWindow({
    width: settings.width,
    height: settings.height,
    minWidth: 360,
    minHeight: 560,
    title: settings.name,
    icon: path.join(__dirname, "icon.png"),
    backgroundColor: settings.background,
    autoHideMenuBar: true,
    webPreferences: { contextIsolation: true, nodeIntegration: false, sandbox: true },
  });
  const page = win.webContents;

  // Links to other sites and email open in the person's own browser or mail app.
  page.setWindowOpenHandler(({ url }) => {
    openOutside(url);
    return { action: "deny" };
  });
  page.on("will-navigate", (event) => {
    if (isOurs(event.url)) return;
    event.preventDefault();
    openOutside(event.url);
  });

  // The page can ask to stay open when work would be lost. Without this, the window would silently refuse to close.
  page.on("will-prevent-unload", (event) => {
    const choice = dialog.showMessageBoxSync(win, {
      type: "question",
      buttons: ["Stay", "Leave"],
      defaultId: 0,
      cancelId: 0,
      message: "Leave without saving?",
      detail: "What you're working on will be lost.",
    });
    if (choice === 1) event.preventDefault();
  });

  win.on("closed", () => (win = null));
  win.loadURL(HOME);
}

function setMenu() {
  const mac = process.platform === "darwin";
  Menu.setApplicationMenu(
    Menu.buildFromTemplate([
      ...(mac ? [{ role: "appMenu" }] : [{ label: "File", submenu: [{ role: "quit" }] }]),
      { role: "editMenu" },
      {
        label: "View",
        submenu: [
          { role: "resetZoom" },
          { role: "zoomIn" },
          { role: "zoomOut" },
          { type: "separator" },
          { role: "togglefullscreen" },
        ],
      },
      { role: "windowMenu" },
    ]),
  );
}

app.setName(settings.name);
if (!app.requestSingleInstanceLock()) app.quit();
else {
  app.on("second-instance", () => {
    if (!win) return;
    if (win.isMinimized()) win.restore();
    win.focus();
  });
  app.whenReady().then(() => {
    protocol.handle("app", serve);
    setPermissions();
    setMenu();
    createWindow();
    app.on("activate", () => win || createWindow());
  });
  app.on("window-all-closed", () => process.platform === "darwin" || app.quit());
}
