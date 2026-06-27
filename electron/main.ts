import { app, BrowserWindow, ipcMain, safeStorage, shell } from 'electron'
import fs from 'fs'
import path from 'path'
import type { UrlProviderId, IocType } from './urlProviders'

// Resolved at runtime — build renames *.js → *.cjs
// eslint-disable-next-line @typescript-eslint/no-require-imports
const { queryUrlProvider, queryIocProvider } = require(path.join(__dirname, 'urlProviders.cjs')) as typeof import('./urlProviders')
// eslint-disable-next-line @typescript-eslint/no-require-imports
const { getOpenAIConfig, loadEnvFile } = require(path.join(__dirname, 'openaiConfig.cjs')) as typeof import('./openaiConfig')
// eslint-disable-next-line @typescript-eslint/no-require-imports
const { chatCompletion, createEmbeddings, testOpenAIConnection } = require(path.join(__dirname, 'openaiProviders.cjs')) as typeof import('./openaiProviders')

const isDev = !app.isPackaged
const VITE_DEV_SERVER_URL = process.env.VITE_DEV_SERVER_URL ?? 'http://127.0.0.1:5173'

const SECRETS_FILENAME = 'integration-secrets.json'

function getSecretsFilePath(): string {
  return path.join(app.getPath('userData'), SECRETS_FILENAME)
}

type SecretsFile = Record<string, string>

function readSecretsFile(): SecretsFile {
  const filePath = getSecretsFilePath()
  try {
    if (fs.existsSync(filePath)) {
      return JSON.parse(fs.readFileSync(filePath, 'utf-8')) as SecretsFile
    }
  } catch {
    /* corrupt file — start fresh */
  }
  return {}
}

function writeSecretsFile(data: SecretsFile): void {
  const filePath = getSecretsFilePath()
  fs.mkdirSync(path.dirname(filePath), { recursive: true })
  fs.writeFileSync(filePath, JSON.stringify(data, null, 2), 'utf-8')
}

function encryptSecret(value: string): string {
  if (safeStorage.isEncryptionAvailable()) {
    return safeStorage.encryptString(value).toString('base64')
  }
  return Buffer.from(value, 'utf-8').toString('base64')
}

function decryptSecret(stored: string): string | null {
  try {
    const buffer = Buffer.from(stored, 'base64')
    if (safeStorage.isEncryptionAvailable()) {
      return safeStorage.decryptString(buffer)
    }
    return buffer.toString('utf-8')
  } catch {
    return null
  }
}

function registerSecretsHandlers(): void {
  ipcMain.handle('secrets:isAvailable', () => safeStorage.isEncryptionAvailable())

  ipcMain.handle('secrets:list', () => {
    return Object.keys(readSecretsFile())
  })

  ipcMain.handle('secrets:get', (_event, integrationId: string) => {
    const data = readSecretsFile()
    const stored = data[integrationId]
    if (!stored) return null
    return decryptSecret(stored)
  })

  ipcMain.handle('secrets:set', (_event, integrationId: string, value: string) => {
    const data = readSecretsFile()
    const trimmed = value.trim()
    if (!trimmed) {
      delete data[integrationId]
    } else {
      data[integrationId] = encryptSecret(trimmed)
    }
    writeSecretsFile(data)
    return true
  })

  ipcMain.handle('secrets:delete', (_event, integrationId: string) => {
    const data = readSecretsFile()
    delete data[integrationId]
    writeSecretsFile(data)
    return true
  })
}

function getApiKeyForProvider(integrationId: string): string | null {
  const data = readSecretsFile()
  const stored = data[integrationId]
  if (stored) return decryptSecret(stored)
  if (integrationId === 'openai') {
    return process.env.OPENAI_API_KEY?.trim() ?? null
  }
  return null
}

function getOpenAIApiKey(): string | null {
  return getApiKeyForProvider('openai')
}

function registerOpenAIHandlers(): void {
  ipcMain.handle('ai:get-config', () => {
    const config = getOpenAIConfig()
    return {
      ...config,
      configured: Boolean(getOpenAIApiKey()),
    }
  })

  ipcMain.handle('ai:is-configured', () => Boolean(getOpenAIApiKey()))

  ipcMain.handle('ai:test-connection', async () => {
    const apiKey = getOpenAIApiKey()
    if (!apiKey) {
      return { ok: false, error: 'No OpenAI API key configured.' }
    }
    return testOpenAIConnection(apiKey)
  })

  ipcMain.handle(
    'ai:chat',
    async (
      _event,
      payload: {
        systemPrompt?: string
        messages: Array<{ role: 'user' | 'assistant'; content: string }>
      },
    ) => {
      const apiKey = getOpenAIApiKey()
      if (!apiKey) {
        return { ok: false, error: 'No OpenAI API key configured.' }
      }
      const result = await chatCompletion(apiKey, payload)
      if (!result.ok || !result.data) {
        return { ok: false, error: result.error ?? 'Chat request failed.' }
      }
      return { ok: true, content: result.data.content, model: result.data.model }
    },
  )

  ipcMain.handle(
    'ai:embed',
    async (_event, payload: { input: string | string[] }) => {
      const apiKey = getOpenAIApiKey()
      if (!apiKey) {
        return { ok: false, error: 'No OpenAI API key configured.' }
      }
      const result = await createEmbeddings(apiKey, payload.input)
      if (!result.ok || !result.data) {
        return { ok: false, error: result.error ?? 'Embedding request failed.' }
      }
      return { ok: true, embeddings: result.data.embeddings, model: result.data.model }
    },
  )
}

function registerIntegrationHandlers(): void {
  ipcMain.handle(
    'integrations:query-provider',
    async (_event, payload: { providerId: UrlProviderId; url: string }) => {
      const { providerId, url } = payload
      if (!url?.trim()) {
        return { ok: false, error: 'URL is required' }
      }
      return queryUrlProvider(providerId, url.trim(), getApiKeyForProvider)
    },
  )

  ipcMain.handle(
    'integrations:query-ioc',
    async (_event, payload: { providerId: UrlProviderId; iocType: IocType; value: string }) => {
      const { providerId, iocType, value } = payload
      if (!value?.trim()) {
        return { ok: false, error: 'IOC value is required' }
      }
      return queryIocProvider(providerId, iocType, value.trim(), getApiKeyForProvider)
    },
  )
}

function getIconPath(): string | undefined {
  const iconsDir = path.join(__dirname, '../build/icons')
  const candidates = process.platform === 'win32'
    ? ['icon.ico', 'icon.png']
    : ['icon.png', 'icon.ico']

  for (const name of candidates) {
    const iconPath = path.join(iconsDir, name)
    if (fs.existsSync(iconPath)) {
      return iconPath
    }
  }

  return undefined
}

function createWindow(): void {
  const mainWindow = new BrowserWindow({
    width: 1440,
    height: 900,
    minWidth: 1024,
    minHeight: 640,
    title: 'Cyber Shark',
    icon: getIconPath(),
    backgroundColor: '#0a0d14',
    show: false,
    autoHideMenuBar: true,
    webPreferences: {
      preload: path.join(__dirname, 'preload.cjs'),
      contextIsolation: true,
      nodeIntegration: false,
      sandbox: true,
      webSecurity: true,
    },
  })

  mainWindow.once('ready-to-show', () => {
    mainWindow.show()
  })

  mainWindow.webContents.on('did-fail-load', (_event, errorCode, errorDescription, validatedURL, isMainFrame) => {
    if (!isMainFrame) return
    console.error('[Cyber Shark] Failed to load:', validatedURL, errorCode, errorDescription)
    if (isDev) {
      const html = encodeURIComponent(
        `<html><body style="background:#0a0d14;color:#e8edf4;font-family:Inter,sans-serif;padding:32px">
          <h1 style="font-size:18px;margin-bottom:12px">Cyber Shark — Dev server unavailable</h1>
          <p style="color:#94a3b8;font-size:13px;line-height:1.6">
            Could not load <code>${validatedURL}</code><br/>
            Error ${errorCode}: ${errorDescription}
          </p>
          <p style="color:#64748b;font-size:12px;margin-top:16px">Run <code>npm run dev:electron</code> and keep the terminal open.</p>
        </body></html>`,
      )
      void mainWindow.loadURL(`data:text/html,${html}`)
    }
  })

  if (isDev) {
    mainWindow.webContents.on('console-message', (_event, level, message, line, sourceId) => {
      if (level >= 2) {
        console.error(`[renderer] ${message} (${sourceId}:${line})`)
      }
    })
  }

  mainWindow.webContents.setWindowOpenHandler(({ url }) => {
    shell.openExternal(url)
    return { action: 'deny' }
  })

  if (isDev) {
    mainWindow.loadURL(VITE_DEV_SERVER_URL)
    mainWindow.webContents.openDevTools({ mode: 'detach' })
  } else {
    mainWindow.loadFile(path.join(__dirname, '../dist/index.html'))
  }
}

app.setName('Cyber Shark')

app.whenReady().then(() => {
  loadEnvFile(path.join(process.cwd(), '.env'))
  loadEnvFile(path.join(__dirname, '..', '.env'))

  registerSecretsHandlers()
  registerIntegrationHandlers()
  registerOpenAIHandlers()
  createWindow()

  app.on('activate', () => {
    if (BrowserWindow.getAllWindows().length === 0) {
      createWindow()
    }
  })
})

app.on('window-all-closed', () => {
  if (process.platform !== 'darwin') {
    app.quit()
  }
})
