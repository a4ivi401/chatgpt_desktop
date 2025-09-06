const { app, BrowserWindow, session } = require('electron')
const path = require('path')

// Отключаем небезопасные практики
app.commandLine.appendSwitch('disable-http-cache')
app.commandLine.appendSwitch('no-proxy-server') // если не нужен прокси

function createWindow() {
	const win = new BrowserWindow({
		width: 1200,
		height: 800,
		icon: path.join(__dirname, 'build/icon.png'),
		webPreferences: {
			partition: 'persist:chatgpt_secure', // Безопасная сессия
			nodeIntegration: false,
			contextIsolation: true,
			sandbox: true, // Песочница для безопасности
			webSecurity: true,
			allowRunningInsecureContent: false,
			enableRemoteModule: false,
			spellcheck: false, // отключаем если не нужен
		},
	})

	// Блокируем небезопасные протоколы
	win.webContents.session.webRequest.onBeforeRequest((details, callback) => {
		const url = details.url.toLowerCase()
		if (
			url.startsWith('file://') &&
			!url.includes('index.html') &&
			!url.includes('chat.openai.com')
		) {
			callback({ cancel: true })
			return
		}
		callback({ cancel: false })
	})

	win.loadURL('https://chat.openai.com')

	// Открываем внешние ссылки в браузере
	win.webContents.setWindowOpenHandler(({ url }) => {
		if (url.startsWith('https://')) {
			require('electron').shell.openExternal(url)
		}
		return { action: 'deny' }
	})
}

// Защита от нескольких инстансов
const gotTheLock = app.requestSingleInstanceLock()
if (!gotTheLock) {
	app.quit()
} else {
	app.on('second-instance', () => {
		if (BrowserWindow.getAllWindows().length) {
			BrowserWindow.getAllWindows()[0].focus()
		}
	})

	app.whenReady().then(() => {
		createWindow()

		app.on('activate', () => {
			if (BrowserWindow.getAllWindows().length === 0) createWindow()
		})
	})
}

// Очистка при выходе (опционально)
app.on('window-all-closed', () => {
	if (process.platform !== 'darwin') app.quit()
})

// Дополнительная защита: очистка куки при выходе (если нужно)
// app.on('before-quit', async () => {
//   const ses = session.fromPartition('persist:chatgpt_secure');
//   await ses.clearStorageData();
// });
