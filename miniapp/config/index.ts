import path from 'path'
import fs from 'fs'
import type { UserConfigExport } from '@tarojs/cli'

function parseDotEnv(filePath: string) {
  const out: Record<string, string> = {}
  if (!fs.existsSync(filePath)) return out
  const lines = fs.readFileSync(filePath, 'utf8').split(/\r?\n/)
  for (const raw of lines) {
    const line = raw.trim()
    if (!line || line.startsWith('#')) continue
    const idx = line.indexOf('=')
    if (idx <= 0) continue
    out[line.slice(0, idx).trim()] = line.slice(idx + 1).trim()
  }
  return out
}

function loadEnvFiles() {
  const appEnv = process.env.STARTER_APP_ENV || (process.env.NODE_ENV === 'production' ? 'production' : 'development')
  const root = path.resolve(__dirname, '..')
  const baseMap = parseDotEnv(path.resolve(root, '.env'))
  for (const [key, value] of Object.entries(baseMap)) {
    if (!process.env[key]) process.env[key] = value
  }
  const modeMap = parseDotEnv(path.resolve(root, `.env.${appEnv}`))
  for (const [key, value] of Object.entries(modeMap)) {
    process.env[key] = value
  }
}

loadEnvFiles()

const config: UserConfigExport = {
  projectName: 'taro-cloudbase-starter',
  date: '2026-06-11',
  designWidth: 750,
  deviceRatio: { 750: 1 } as any,
  sourceRoot: 'src',
  outputRoot: 'dist',
  plugins: [],
  defineConstants: {
    API_BASE: JSON.stringify(process.env.TARO_APP_API_BASE || ''),
    USE_CLOUDBASE: JSON.stringify(process.env.TARO_APP_USE_CLOUDBASE !== 'false'),
    CLOUDBASE_ENV: JSON.stringify(process.env.TARO_APP_CLOUDBASE_ENV || '')
  },
  sass: {
    resource: [path.resolve(__dirname, '..', 'src/styles/tokens.scss')]
  },
  framework: 'react',
  compiler: { type: 'webpack5', prebundle: { enable: false } } as any,
  cache: { enable: false },
  alias: {
    '@': path.resolve(__dirname, '..', 'src')
  },
  mini: {
    webpackChain(chain) {
      chain.devtool(false)
    },
    postcss: {
      pxtransform: { enable: true, config: {} },
      url: { enable: true, config: { limit: 1024 } },
      cssModules: {
        enable: false,
        config: { namingPattern: 'module', generateScopedName: '[name]__[local]___[hash:base64:5]' }
      }
    }
  }
}

export default function (merge: (...args: any[]) => any) {
  if (process.env.NODE_ENV === 'development') {
    return merge({}, config, require('./dev').default)
  }
  return merge({}, config, require('./prod').default)
}
