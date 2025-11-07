# Electron应用跨平台打包与自动更新研究报告

## 研究概述

本文档研究了Electron应用在Windows和macOS平台上的打包、自动更新、代码签名以及CI/CD部署的完整解决方案。

---

## 一、技术决策

### 跨平台打包与更新

**决策**: electron-builder + electron-updater + GitHub Actions

**理由**:
1. **成熟度高**: electron-builder是Electron生态系统中最成熟的打包解决方案，拥有活跃的社区支持（2025年仍在积极维护）
2. **开箱即用**: 内置auto-update支持，无需额外配置复杂的更新服务器
3. **多平台支持**: 原生支持Windows、macOS、Linux多种平台和打包格式
4. **CI/CD友好**: 提供Docker镜像和GitHub Actions集成，可在任何平台构建任何目标平台的安装包
5. **发布灵活**: 支持GitHub Releases、Amazon S3、DigitalOcean Spaces等多种发布渠道
6. **代码签名集成**: 内置对Windows Authenticode和macOS公证的完整支持

**考虑的替代方案**:

#### 方案A: Tauri
**优点**:
- 极小的包体积（2.5-3 MB vs Electron的80-120 MB）
- 更低的内存占用（30-40 MB vs 200-300 MB）
- 更快的启动速度（<500ms vs 1-2秒）
- 使用系统原生WebView，无需打包Chromium
- Rust编译为原生二进制，性能更优
- 2024年发布2.0版本后采用率增长35%

**缺点**:
- 生态系统不如Electron成熟
- 跨平台UI一致性可能存在问题（依赖系统WebView）
- 需要Rust开发经验
- 社区资源和成熟案例较少
- 对于现有Electron项目迁移成本高

**适用场景**: 新项目且对包体积和性能有极高要求，团队愿意投入Rust学习成本

#### 方案B: 纯Web版PWA（Progressive Web App）
**优点**:
- 体积极小（通常<1MB）
- 自动更新，服务器端推送
- 跨平台兼容（桌面+移动）
- SEO友好，可被搜索引擎索引
- 基于浏览器安全模型，HTTPS保障
- 开发成本低，无需多平台适配
- 首次加载后近乎即时启动

**缺点**:
- 系统集成能力受限（无法完全访问文件系统和原生API）
- 功能受浏览器版本限制
- 离线能力有限
- 无法深度访问操作系统功能
- File System Access API权限受限
- 用户体验依赖浏览器环境

**适用场景**: 轻量级应用，不需要深度系统集成，主要面向在线用户

---

## 二、实现要点

### 1. electron-builder配置文件示例

#### package.json配置
```json
{
  "name": "novel-editor",
  "productName": "Novel Editor",
  "version": "1.0.0",
  "description": "Professional novel writing application",
  "main": "main.js",
  "scripts": {
    "start": "electron .",
    "build": "electron-builder",
    "build:win": "electron-builder --win",
    "build:mac": "electron-builder --mac",
    "build:linux": "electron-builder --linux",
    "release": "electron-builder --publish always"
  },
  "build": {
    "appId": "com.yourcompany.noveleditor",
    "productName": "Novel Editor",
    "copyright": "Copyright © 2025 ${author}",

    // 生成所有渠道的更新文件（支持beta/alpha渠道）
    "generateUpdatesFilesForAllChannels": true,

    // 公共文件配置
    "files": [
      "dist/**/*",
      "main.js",
      "preload.js",
      "package.json"
    ],

    // macOS配置
    "mac": {
      "category": "public.app-category.productivity",
      "target": [
        {
          "target": "dmg",
          "arch": ["x64", "arm64"]
        },
        {
          "target": "zip",
          "arch": ["x64", "arm64"]
        }
      ],
      "hardenedRuntime": true,
      "gatekeeperAssess": false,
      "entitlements": "build/entitlements.mac.plist",
      "entitlementsInherit": "build/entitlements.mac.plist",
      "notarize": {
        "teamId": "YOUR_TEAM_ID"
      }
    },

    // Windows配置
    "win": {
      "target": [
        {
          "target": "nsis",
          "arch": ["x64", "ia32"]
        },
        {
          "target": "portable",
          "arch": ["x64"]
        }
      ],
      "signingHashAlgorithms": ["sha256"],
      // Azure Trusted Signing配置（推荐方案）
      "azureSignOptions": {
        "endpoint": "https://xxx.codesigning.azure.net/",
        "codeSigningAccountName": "your-account",
        "certificateProfileName": "your-profile"
      },
      // 或传统证书方式
      "certificateFile": "path/to/cert.pfx",
      "certificatePassword": "${env.WIN_CSC_PASSWORD}"
    },

    // NSIS安装程序配置
    "nsis": {
      "oneClick": false,
      "allowToChangeInstallationDirectory": true,
      "perMachine": true,
      "createDesktopShortcut": true,
      "createStartMenuShortcut": true,
      "differentialPackage": true  // 启用差异更新
    },

    // Linux配置
    "linux": {
      "target": ["AppImage", "deb", "rpm"],
      "category": "Office"
    },

    // 发布配置
    "publish": [
      {
        "provider": "github",
        "owner": "your-username",
        "repo": "novel-editor",
        "releaseType": "release"  // 或 "draft" 用于草稿发布
      }
    ],

    // 或使用S3
    // "publish": [
    //   {
    //     "provider": "s3",
    //     "bucket": "your-bucket",
    //     "region": "us-east-1",
    //     "path": "releases"
    //   }
    // ],

    // 目录结构
    "directories": {
      "output": "release",
      "buildResources": "build"
    }
  },
  "devDependencies": {
    "electron": "^28.0.0",
    "electron-builder": "^24.9.0"
  },
  "dependencies": {
    "electron-updater": "^6.4.0"
  }
}
```

#### macOS entitlements.mac.plist
```xml
<?xml version="1.0" encoding="UTF-8"?>
<!DOCTYPE plist PUBLIC "-//Apple//DTD PLIST 1.0//EN" "http://www.apple.com/DTDs/PropertyList-1.0.dtd">
<plist version="1.0">
<dict>
    <key>com.apple.security.cs.allow-jit</key>
    <true/>
    <key>com.apple.security.cs.allow-unsigned-executable-memory</key>
    <true/>
    <key>com.apple.security.cs.allow-dyld-environment-variables</key>
    <true/>
    <key>com.apple.security.cs.disable-library-validation</key>
    <true/>
    <key>com.apple.security.network.client</key>
    <true/>
    <key>com.apple.security.network.server</key>
    <true/>
</dict>
</plist>
```

---

### 2. 代码签名流程

#### Windows代码签名（Authenticode）

**重要变化（2025年）**:
- 2025年5月30日后签发的证书有效期不超过460天
- 简单的OV证书已无法消除SmartScreen警告，必须使用EV证书或Azure Trusted Signing
- 所有代码签名密钥必须存储在FIPS兼容的HSM或硬件令牌中

**方案1: Azure Trusted Signing（推荐）**

优势：
- 最便宜的选项（$9.99-10/月）
- 无需USB令牌或HSM硬件
- 云端签名，CI/CD友好
- 自动消除SmartScreen警告
- 2025年10月起对美加地区组织和个人开发者开放

申请流程：
1. 创建Azure账户
2. 设置Trusted Signing账户（使用快速启动指南）
3. 创建App Registration并生成Secret
4. 分配"Trusted Signing Certificate Profile Signer"角色
5. 在electron-builder中配置`azureSignOptions`

环境变量配置：
```bash
AZURE_TENANT_ID=your-tenant-id
AZURE_CLIENT_ID=your-client-id
AZURE_CLIENT_SECRET=your-client-secret
AZURE_ENDPOINT=https://xxx.codesigning.azure.net/
```

**方案2: 传统EV证书**

证书提供商及价格（2025年）：
- **DigiCert EV Code Signing**: $499.99/年
- **Sectigo EV Code Signing**: $279.99-298/年
- **Sectigo Standard Code Signing**: $211.46-226/年（不推荐，无法消除SmartScreen）

申请流程：
1. 选择证书提供商（DigiCert、Sectigo、GlobalSign等）
2. 提交组织验证材料（3年以上可验证业务历史）
3. 完成身份验证
4. 获取USB令牌或HSM访问权限
5. 在CI中配置云端签名服务（推荐）或本地签名

签名工具：
- Electron生态系统统一使用`@electron/windows-sign`
- 通过`windowsSign`属性配置
- 支持Electron Forge、@electron/packager、electron-winstaller等

#### macOS代码签名与公证（Notarization）

**要求**:
- 自macOS 10.15 Catalina起，所有非Mac App Store分发的应用必须公证
- 需要加入Apple Developer Program（$99/年）
- 必须启用Hardened Runtime

**证书申请流程**:
1. 加入Apple Developer Program（$99/年）
2. 在Keychain Access中生成CSR（Certificate Signing Request）
3. 访问Apple Developer网站（https://developer.apple.com/account/resources/certificates/add）
4. 选择证书类型：
   - **Developer ID Application**: 签名App（.app）
   - **Developer ID Installer**: 签名安装包（.pkg）
5. 上传CSR，选择G2 Sub-CA (Xcode 11.4.1或更高)
6. 下载证书并导入Keychain

**公证认证方法（3选1）**:

**方法1: App Store Connect API Key（推荐）**
```bash
# 环境变量
APPLE_API_KEY=your-key-id          # 10字符字母数字
APPLE_API_ISSUER=your-issuer-id    # UUID格式
APPLE_API_KEY_PATH=/path/to/AuthKey_XXXXX.p8
```

申请步骤：
1. 访问App Store Connect
2. 创建具有App Manager权限的Team Key
3. 记录Issuer ID和Key ID
4. 下载.p8 API密钥文件

**方法2: App-specific Password**
```bash
APPLE_ID=your@email.com
APPLE_APP_SPECIFIC_PASSWORD=xxxx-xxxx-xxxx-xxxx
APPLE_TEAM_ID=XXXXXXXXXX
```

**方法3: Keychain Profile**
```bash
# 使用xcrun存储凭证
xcrun notarytool store-credentials "profile-name" \
  --apple-id "your@email.com" \
  --team-id "XXXXXXXXXX" \
  --password "app-specific-password"
```

**electron-builder配置**:
```javascript
// package.json
{
  "build": {
    "mac": {
      "hardenedRuntime": true,
      "gatekeeperAssess": false,
      "entitlements": "build/entitlements.mac.plist",
      "entitlementsInherit": "build/entitlements.mac.plist",
      "notarize": {
        "teamId": "XXXXXXXXXX"  // 从环境变量读取API Key
      }
    }
  }
}
```

**公证时间**: 通常1-2分钟

**使用@electron/notarize（独立方案）**:
```javascript
// afterSign hook
const { notarize } = require('@electron/notarize');

exports.default = async function notarizing(context) {
  const { electronPlatformName, appOutDir } = context;
  if (electronPlatformName !== 'darwin') return;

  const appName = context.packager.appInfo.productFilename;

  return await notarize({
    appBundleId: 'com.yourcompany.noveleditor',
    appPath: `${appOutDir}/${appName}.app`,
    appleApiKey: process.env.APPLE_API_KEY,
    appleApiIssuer: process.env.APPLE_API_ISSUER,
  });
};
```

---

### 3. 自动更新检测和安装流程

#### 主进程实现（main.js）
```javascript
const { app, BrowserWindow } = require('electron');
const { autoUpdater } = require('electron-updater');
const log = require('electron-log');

// 配置日志
autoUpdater.logger = log;
autoUpdater.logger.transports.file.level = 'info';
log.info('App starting...');

// 配置更新渠道
// 可选: 'latest', 'beta', 'alpha'
// beta用户会收到beta和latest版本
// alpha用户会收到alpha、beta和latest版本
autoUpdater.channel = 'latest';

// 允许降级（切换渠道时）
autoUpdater.allowDowngrade = false;

// 自动下载更新
autoUpdater.autoDownload = true;

// 自动安装更新（退出后）
autoUpdater.autoInstallOnAppQuit = true;

let mainWindow;

function createWindow() {
  mainWindow = new BrowserWindow({
    width: 1200,
    height: 800,
    webPreferences: {
      nodeIntegration: false,
      contextIsolation: true,
      preload: path.join(__dirname, 'preload.js')
    }
  });

  mainWindow.loadFile('index.html');
}

// 应用启动时检查更新
app.on('ready', () => {
  createWindow();

  // 延迟检查更新，避免Squirrel.Windows文件锁定问题
  setTimeout(() => {
    checkForUpdates();
  }, 3000);
});

function checkForUpdates() {
  // 在开发环境中跳过更新检查
  if (process.env.NODE_ENV === 'development') {
    log.info('Dev mode: skipping update check');
    return;
  }

  autoUpdater.checkForUpdates();
}

// 更新事件监听
autoUpdater.on('checking-for-update', () => {
  log.info('Checking for update...');
  sendStatusToWindow('Checking for updates...');
});

autoUpdater.on('update-available', (info) => {
  log.info('Update available:', info);
  sendStatusToWindow('Update available. Downloading...');
});

autoUpdater.on('update-not-available', (info) => {
  log.info('Update not available:', info);
  sendStatusToWindow('App is up to date');
});

autoUpdater.on('error', (err) => {
  log.error('Error in auto-updater:', err);
  sendStatusToWindow(`Update error: ${err.message}`);

  // 错误恢复：记录错误但不阻塞应用
  // 可以实现重试机制
  if (err.message.includes('ENOTFOUND') || err.message.includes('ETIMEDOUT')) {
    log.info('Network error, will retry on next app start');
  }
});

autoUpdater.on('download-progress', (progressObj) => {
  let message = `Download speed: ${progressObj.bytesPerSecond}`;
  message += ` - Downloaded ${progressObj.percent}%`;
  message += ` (${progressObj.transferred}/${progressObj.total})`;

  log.info(message);
  sendStatusToWindow(message);

  // 发送进度到渲染进程
  mainWindow.webContents.send('download-progress', {
    percent: progressObj.percent,
    transferred: progressObj.transferred,
    total: progressObj.total
  });
});

autoUpdater.on('update-downloaded', (info) => {
  log.info('Update downloaded:', info);
  sendStatusToWindow('Update downloaded. Will install on quit.');

  // 通知用户更新已就绪
  mainWindow.webContents.send('update-ready', info);

  // 可选：提示用户立即重启
  // const { dialog } = require('electron');
  // dialog.showMessageBox({
  //   type: 'info',
  //   title: 'Update Ready',
  //   message: 'A new version has been downloaded. Restart the application to apply the updates.',
  //   buttons: ['Restart', 'Later']
  // }).then((returnValue) => {
  //   if (returnValue.response === 0) {
  //     autoUpdater.quitAndInstall();
  //   }
  // });
});

function sendStatusToWindow(text) {
  if (mainWindow) {
    mainWindow.webContents.send('update-status', text);
  }
}

// 手动检查更新（从菜单或按钮触发）
const { ipcMain } = require('electron');
ipcMain.on('check-for-updates', () => {
  checkForUpdates();
});

ipcMain.on('quit-and-install', () => {
  autoUpdater.quitAndInstall();
});
```

#### 预加载脚本（preload.js）
```javascript
const { contextBridge, ipcRenderer } = require('electron');

contextBridge.exposeInMainWorld('electronAPI', {
  checkForUpdates: () => ipcRenderer.send('check-for-updates'),
  quitAndInstall: () => ipcRenderer.send('quit-and-install'),
  onUpdateStatus: (callback) => ipcRenderer.on('update-status', (_, text) => callback(text)),
  onDownloadProgress: (callback) => ipcRenderer.on('download-progress', (_, progress) => callback(progress)),
  onUpdateReady: (callback) => ipcRenderer.on('update-ready', (_, info) => callback(info))
});
```

#### 渲染进程实现（renderer.js）
```javascript
// 更新状态显示
window.electronAPI.onUpdateStatus((status) => {
  document.getElementById('update-status').textContent = status;
});

// 下载进度
window.electronAPI.onDownloadProgress((progress) => {
  const progressBar = document.getElementById('progress-bar');
  const progressText = document.getElementById('progress-text');

  progressBar.style.width = `${progress.percent}%`;
  progressText.textContent = `Downloading: ${Math.round(progress.percent)}%`;
});

// 更新就绪
window.electronAPI.onUpdateReady((info) => {
  const modal = document.getElementById('update-modal');
  modal.style.display = 'block';

  document.getElementById('update-version').textContent = info.version;
  document.getElementById('release-notes').textContent = info.releaseNotes;
});

// 手动检查更新按钮
document.getElementById('check-updates-btn').addEventListener('click', () => {
  window.electronAPI.checkForUpdates();
});

// 立即安装按钮
document.getElementById('install-now-btn').addEventListener('click', () => {
  window.electronAPI.quitAndInstall();
});
```

#### 更新失败回滚机制

electron-updater本身不提供完整的回滚机制，需要应用层实现：

```javascript
const Store = require('electron-store');
const store = new Store();

// 更新前保存当前版本
autoUpdater.on('update-downloaded', (info) => {
  store.set('lastWorkingVersion', app.getVersion());
  store.set('updateAttempt', {
    version: info.version,
    timestamp: Date.now(),
    status: 'pending'
  });
});

// 应用启动时检查更新状态
app.on('ready', () => {
  const updateAttempt = store.get('updateAttempt');

  if (updateAttempt && updateAttempt.status === 'pending') {
    // 如果启动成功，标记更新成功
    store.set('updateAttempt.status', 'success');
    log.info('Update successful:', updateAttempt.version);
  }

  createWindow();
});

// 处理崩溃（需要额外的崩溃报告工具如Sentry）
// 如果检测到新版本崩溃，可以：
// 1. 修改update server的latest.yml，回退版本号到上一个稳定版
// 2. 使用allowDowngrade选项
autoUpdater.allowDowngrade = true;

// 或实现手动回滚
function rollbackUpdate() {
  const lastVersion = store.get('lastWorkingVersion');
  // 通过修改服务器上的latest.yml文件回滚
  // 或提示用户下载特定版本
}
```

---

### 4. CI/CD工作流配置（GitHub Actions）

#### .github/workflows/build-release.yml
```yaml
name: Build and Release

on:
  push:
    tags:
      - 'v*.*.*'           # 生产版本: v1.0.0
      - 'v*.*.*-beta.*'    # Beta版本: v1.0.0-beta.1
      - 'v*.*.*-alpha.*'   # Alpha版本: v1.0.0-alpha.1
  workflow_dispatch:       # 手动触发

jobs:
  release:
    runs-on: ${{ matrix.os }}

    strategy:
      matrix:
        os: [macos-latest, ubuntu-latest, windows-latest]
        include:
          - os: macos-latest
            arch: 'x64,arm64'
          - os: ubuntu-latest
            arch: 'x64'
          - os: windows-latest
            arch: 'x64'

    steps:
      - name: Checkout code
        uses: actions/checkout@v4

      - name: Setup Node.js
        uses: actions/setup-node@v4
        with:
          node-version: '20'
          cache: 'npm'

      - name: Install dependencies
        run: npm ci

      - name: Build application
        run: npm run build

      # macOS签名和公证
      - name: Import macOS certificates
        if: matrix.os == 'macos-latest'
        env:
          APPLE_CERTIFICATE: ${{ secrets.APPLE_CERTIFICATE }}
          APPLE_CERTIFICATE_PASSWORD: ${{ secrets.APPLE_CERTIFICATE_PASSWORD }}
          KEYCHAIN_PASSWORD: ${{ secrets.KEYCHAIN_PASSWORD }}
        run: |
          # 创建临时keychain
          security create-keychain -p "$KEYCHAIN_PASSWORD" build.keychain
          security default-keychain -s build.keychain
          security unlock-keychain -p "$KEYCHAIN_PASSWORD" build.keychain

          # 导入证书
          echo "$APPLE_CERTIFICATE" | base64 --decode > certificate.p12
          security import certificate.p12 -k build.keychain -P "$APPLE_CERTIFICATE_PASSWORD" -T /usr/bin/codesign
          security set-key-partition-list -S apple-tool:,apple:,codesign: -s -k "$KEYCHAIN_PASSWORD" build.keychain

          rm -f certificate.p12

      # Windows签名（Azure Trusted Signing）
      - name: Setup Azure Trusted Signing
        if: matrix.os == 'windows-latest'
        env:
          AZURE_TENANT_ID: ${{ secrets.AZURE_TENANT_ID }}
          AZURE_CLIENT_ID: ${{ secrets.AZURE_CLIENT_ID }}
          AZURE_CLIENT_SECRET: ${{ secrets.AZURE_CLIENT_SECRET }}
        run: |
          echo "Azure Trusted Signing configured"

      # 或使用传统证书
      # - name: Setup Windows certificate
      #   if: matrix.os == 'windows-latest'
      #   env:
      #     WINDOWS_CERTIFICATE: ${{ secrets.WINDOWS_CERTIFICATE }}
      #     WINDOWS_CERTIFICATE_PASSWORD: ${{ secrets.WINDOWS_CERTIFICATE_PASSWORD }}
      #   run: |
      #     echo "${{ secrets.WINDOWS_CERTIFICATE }}" | base64 --decode > certificate.pfx

      - name: Build and release
        uses: samuelmeuli/action-electron-builder@v1
        env:
          # GitHub token for releasing to GitHub Releases
          GH_TOKEN: ${{ secrets.GITHUB_TOKEN }}

          # macOS公证
          APPLE_ID: ${{ secrets.APPLE_ID }}
          APPLE_APP_SPECIFIC_PASSWORD: ${{ secrets.APPLE_APP_SPECIFIC_PASSWORD }}
          APPLE_TEAM_ID: ${{ secrets.APPLE_TEAM_ID }}

          # 或使用API Key（推荐）
          # APPLE_API_KEY: ${{ secrets.APPLE_API_KEY }}
          # APPLE_API_ISSUER: ${{ secrets.APPLE_API_ISSUER }}

          # Windows签名
          # WIN_CSC_PASSWORD: ${{ secrets.WINDOWS_CERTIFICATE_PASSWORD }}

          # Azure Trusted Signing
          AZURE_TENANT_ID: ${{ secrets.AZURE_TENANT_ID }}
          AZURE_CLIENT_ID: ${{ secrets.AZURE_CLIENT_ID }}
          AZURE_CLIENT_SECRET: ${{ secrets.AZURE_CLIENT_SECRET }}
        with:
          # 只在tag push时发布
          release: ${{ startsWith(github.ref, 'refs/tags/v') }}

          # macOS需要在macOS运行器上构建
          # Windows可以在任何平台构建（使用wine）
          # Linux可以在任何平台构建（使用Docker）
          mac_certs: ${{ secrets.APPLE_CERTIFICATE }}
          mac_certs_password: ${{ secrets.APPLE_CERTIFICATE_PASSWORD }}

      - name: Cleanup keychain (macOS)
        if: matrix.os == 'macos-latest' && always()
        run: |
          security delete-keychain build.keychain

      - name: Upload artifacts
        uses: actions/upload-artifact@v4
        with:
          name: ${{ matrix.os }}-build
          path: |
            release/*.exe
            release/*.dmg
            release/*.AppImage
            release/*.deb
            release/*.rpm
            release/*.zip
            release/*.yml
            release/*.yaml
          retention-days: 14

  # 创建GitHub Release（所有平台构建完成后）
  create-release:
    needs: release
    runs-on: ubuntu-latest
    if: startsWith(github.ref, 'refs/tags/v')

    steps:
      - name: Checkout code
        uses: actions/checkout@v4

      - name: Download all artifacts
        uses: actions/download-artifact@v4
        with:
          path: artifacts

      - name: Create Release
        uses: softprops/action-gh-release@v1
        with:
          draft: true  # 创建草稿，手动检查后发布
          prerelease: ${{ contains(github.ref, 'beta') || contains(github.ref, 'alpha') }}
          generate_release_notes: true
          files: |
            artifacts/**/*.exe
            artifacts/**/*.dmg
            artifacts/**/*.AppImage
            artifacts/**/*.deb
            artifacts/**/*.rpm
            artifacts/**/*.zip
            artifacts/**/*.yml
            artifacts/**/*.yaml
```

#### GitHub Secrets配置清单

必需的Secrets：
```
# macOS签名和公证
APPLE_CERTIFICATE           # Base64编码的.p12证书
APPLE_CERTIFICATE_PASSWORD  # 证书密码
KEYCHAIN_PASSWORD          # Keychain密码（随机生成）
APPLE_ID                   # Apple ID邮箱
APPLE_APP_SPECIFIC_PASSWORD # App专用密码
APPLE_TEAM_ID              # Team ID

# 或使用API Key（推荐）
APPLE_API_KEY              # API Key ID
APPLE_API_ISSUER           # Issuer ID
# 需要将.p8文件内容作为secret存储

# Windows签名（Azure Trusted Signing）
AZURE_TENANT_ID
AZURE_CLIENT_ID
AZURE_CLIENT_SECRET

# 或传统证书
WINDOWS_CERTIFICATE         # Base64编码的.pfx证书
WINDOWS_CERTIFICATE_PASSWORD

# GitHub Release
GITHUB_TOKEN               # 自动提供，无需配置
```

---

### 5. 发布清单（检查项）

#### 发布前检查清单

**代码质量**
- [ ] 所有测试通过（单元测试、集成测试、E2E测试）
- [ ] 代码审查完成
- [ ] 无已知的Critical/High优先级Bug
- [ ] 性能测试通过（启动时间、内存占用）
- [ ] 安全扫描通过（依赖漏洞检查）

**版本管理**
- [ ] 更新package.json版本号
  - 生产版本：`1.0.0`
  - Beta版本：`1.0.0-beta.1`
  - Alpha版本：`1.0.0-alpha.1`
- [ ] 更新CHANGELOG.md
- [ ] 准备Release Notes（用户友好的更新说明）
- [ ] 确认版本号符合语义化版本规范（SemVer）

**构建配置**
- [ ] 验证electron-builder配置
- [ ] 确认appId正确设置
- [ ] 检查打包文件列表（files字段）
- [ ] 验证发布渠道配置（publish字段）
- [ ] 确认generateUpdatesFilesForAllChannels已启用（多渠道发布）

**代码签名（Windows）**
- [ ] 证书有效期检查（至少剩余30天）
- [ ] Azure Trusted Signing配置验证
  - [ ] Endpoint正确
  - [ ] Account Name和Profile Name正确
  - [ ] 环境变量已设置
- [ ] 或传统证书配置
  - [ ] .pfx文件路径正确
  - [ ] 密码环境变量已设置
- [ ] 本地测试签名成功
- [ ] 验证签名算法（sha256）

**代码签名（macOS）**
- [ ] Developer ID证书有效（未过期）
- [ ] Team ID正确
- [ ] Hardened Runtime已启用
- [ ] Entitlements文件配置正确
- [ ] 公证认证配置验证
  - [ ] API Key方式：Key ID、Issuer ID、.p8文件
  - [ ] 或App-specific Password方式：Apple ID、密码、Team ID
- [ ] 本地公证测试通过（1-2分钟）
- [ ] GateKeeper检查通过

**自动更新**
- [ ] electron-updater配置正确
- [ ] 更新渠道设置正确（latest/beta/alpha）
- [ ] autoDownload和autoInstallOnAppQuit配置符合预期
- [ ] 更新服务器可访问（GitHub Releases或S3）
- [ ] 差异更新已启用（differentialPackage: true）
- [ ] 更新日志记录已配置

**CI/CD**
- [ ] GitHub Actions workflow配置正确
- [ ] 所有必需的Secrets已配置
- [ ] Matrix构建策略覆盖所有目标平台
- [ ] 构建触发条件正确（tag push）
- [ ] Release创建配置正确（draft/prerelease）

**平台特定**
- [ ] Windows
  - [ ] NSIS安装程序配置（oneClick、perMachine等）
  - [ ] 桌面快捷方式和开始菜单快捷方式
  - [ ] 卸载程序测试
- [ ] macOS
  - [ ] DMG和ZIP格式都已生成
  - [ ] Universal binary（x64 + arm64）或分别构建
  - [ ] 应用图标和DMG背景
- [ ] Linux
  - [ ] AppImage、deb、rpm格式
  - [ ] Desktop entry文件

**测试（各平台）**
- [ ] Windows 10/11全新安装测试
- [ ] macOS（Intel和Apple Silicon）安装测试
- [ ] Linux主流发行版安装测试
- [ ] 从旧版本升级测试（自动更新）
- [ ] 签名验证（证书信息显示正确）
- [ ] SmartScreen/GateKeeper检查通过

**Beta测试渠道**
- [ ] Beta版本已标记（version: x.x.x-beta.x）
- [ ] Beta测试用户组已通知
- [ ] 收集Beta反馈的流程已建立
- [ ] Beta -> Production升级路径测试

**文档**
- [ ] 用户文档更新
- [ ] 安装指南更新
- [ ] 故障排除文档
- [ ] API文档（如有）

**发布后**
- [ ] 监控崩溃报告（前24小时）
- [ ] 监控自动更新成功率
- [ ] 检查GitHub Issues新增问题
- [ ] 准备Hotfix流程（如需要）

**回滚准备**
- [ ] 上一个稳定版本可随时获取
- [ ] latest.yml回滚脚本准备（修改版本号）
- [ ] 紧急通知渠道测试

#### Beta测试渠道流程

**设置Beta渠道**
1. 在package.json中设置版本为`x.x.x-beta.x`
2. 启用`generateUpdatesFilesForAllChannels: true`
3. 构建并发布到GitHub Releases（标记为pre-release）

**客户端配置**
```javascript
// 用户可切换渠道
const settings = require('electron-store');
const userChannel = settings.get('updateChannel', 'latest');
autoUpdater.channel = userChannel;  // 'latest', 'beta', 'alpha'
```

**分阶段发布（Staged Rollouts）**
```yaml
# latest.yml
version: 1.1.0
path: NovelEditor-Setup-1.1.0.exe
sha512: xxxx
stagingPercentage: 10  # 先发布给10%用户
```

逐步增加：10% -> 25% -> 50% -> 100%

---

## 三、增量更新（减少下载量）

### 差异更新机制

**electron-updater内置支持**:
- 使用7zip blockmap算法
- 只下载文件变化的块
- 自动生成`.blockmap`文件

**配置**:
```json
{
  "build": {
    "nsis": {
      "differentialPackage": true
    }
  }
}
```

**实际效果**:
- 简单更改：下载2-5 MB
- 中等更改：下载10-40 MB
- 大规模更改：可能接近完整包大小

**局限性**:
- ASAR文件是单个大文件，任何内部更改都会导致大量块变化
- 禁用ASAR可改善差异更新效果，但会暴露源代码

**优化建议**:
```json
{
  "build": {
    "asar": false,  // 禁用ASAR以改善差异更新
    // 或使用ASAR但将大文件外置
    "asarUnpack": [
      "**/*.node",
      "resources/**/*"
    ]
  }
}
```

### 真正的Delta更新（第三方方案）

**electron-delta**（商业方案）:
- 使用二进制diff算法
- 通常只需下载<1MB
- 需要自建更新服务器
- 官网：https://electrondelta.com

**electron-differential-updater**（社区方案）:
- 仅macOS支持
- 需要自行实现服务器端

**权衡**:
- 内置差异更新：简单，但效果有限
- 真正Delta更新：高效，但需要额外成本和维护

---

## 四、更新服务器选择

### 方案对比

| 方案 | 成本 | 维护 | 带宽 | 私有仓库支持 | 推荐场景 |
|------|------|------|------|--------------|----------|
| **GitHub Releases** | 免费 | 无 | GitHub CDN | 有限 | 开源项目 |
| **Amazon S3** | 按用量 | 低 | CloudFront | 是 | 商业项目 |
| **DigitalOcean Spaces** | $5/月起 | 低 | CDN included | 是 | 中小项目 |
| **Electron Release Server** | 服务器成本 | 中 | 自建 | 是 | 需要管理界面 |
| **Nucleus** | 服务器成本 | 中 | 静态文件 | 是 | 多应用管理 |
| **Hazel** | 免费(Vercel) | 低 | Vercel CDN | 是 | 简单项目 |
| **Nuts** | 服务器成本 | 中 | 自建+GitHub | 是 | GitHub集成 |

### GitHub Releases配置
```json
{
  "publish": [
    {
      "provider": "github",
      "owner": "your-username",
      "repo": "novel-editor",
      "private": false,  // 私有仓库需要token
      "releaseType": "release"  // 或 "draft"
    }
  ]
}
```

优点：
- 完全免费
- 自动CDN加速
- 与CI/CD无缝集成
- 版本管理自动化

缺点：
- 私有仓库需要额外配置token
- 依赖GitHub可用性
- 大文件有限制（2GB）

### Amazon S3配置
```json
{
  "publish": [
    {
      "provider": "s3",
      "bucket": "your-app-updates",
      "region": "us-east-1",
      "path": "releases",
      "acl": "public-read"
    }
  ]
}
```

优点：
- 可靠性极高（99.999999999%）
- 支持CloudFront CDN
- 完全控制
- 支持差异更新

缺点：
- 有成本（存储+流量）
- 需要管理AWS账户

---

## 五、风险与缓解

### 风险1: 代码签名证书过期或丢失
**影响**: 无法发布新版本，用户无法安装更新

**缓解策略**:
- 设置证书过期提醒（提前60天）
- 使用云端签名服务（Azure Trusted Signing）避免证书管理
- 证书备份到安全的密钥管理系统
- 记录证书申请流程，确保可快速重新申请
- CI/CD中使用环境变量而非硬编码证书

### 风险2: 自动更新推送后发现严重Bug
**影响**: 所有用户自动升级到有问题的版本

**缓解策略**:
- 使用Beta渠道先行测试（10%用户）
- 实施分阶段发布（stagingPercentage: 10 -> 25 -> 50 -> 100）
- 保留回滚能力：修改latest.yml降低版本号
- 启用崩溃报告（Sentry、BugSnag）实时监控
- 前24小时密切监控GitHub Issues和用户反馈
- 准备Hotfix流程，可在1小时内发布修复版本

**回滚操作**:
```yaml
# 手动编辑GitHub Release中的latest.yml
version: 1.0.0  # 从1.1.0回滚到1.0.0
path: NovelEditor-Setup-1.0.0.exe
sha512: [1.0.0的hash]
```

### 风险3: 更新下载失败或安装失败
**影响**: 用户无法获得新功能和Bug修复

**缓解策略**:
- 启用差异更新减少下载量
- 实现重试机制（网络错误自动重试3次）
- 记录详细更新日志（electron-log）
- 提供手动下载链接作为备选
- 检测网络状况，在弱网环境延迟更新
- 实现更新失败通知，引导用户手动更新

**错误处理**:
```javascript
let retryCount = 0;
const MAX_RETRIES = 3;

autoUpdater.on('error', (err) => {
  log.error('Update error:', err);

  if (err.message.includes('ENOTFOUND') || err.message.includes('ETIMEDOUT')) {
    retryCount++;
    if (retryCount < MAX_RETRIES) {
      log.info(`Retry update check (${retryCount}/${MAX_RETRIES})`);
      setTimeout(() => autoUpdater.checkForUpdates(), 60000);
    } else {
      // 提示用户手动下载
      showManualDownloadDialog();
    }
  }
});
```

### 风险4: macOS公证失败或耗时过长
**影响**: 无法在macOS上分发应用，或CI/CD流程超时

**缓解策略**:
- 使用API Key认证而非密码（更可靠）
- 提前验证公证配置（本地测试）
- CI/CD超时设置为30分钟（正常1-2分钟，异常可能更长）
- 准备fallback：公证失败时生成未公证版本用于紧急修复
- 监控Apple开发者系统状态页面
- 保留Apple支持联系方式用于紧急情况

### 风险5: 不同平台构建环境差异
**影响**: 某些平台的构建失败或产生错误包

**缓解策略**:
- 使用Docker统一构建环境
- 每个平台都在原生环境中测试（不要只在Windows上构建macOS包）
- CI/CD矩阵策略覆盖所有目标平台
- 锁定依赖版本（package-lock.json）
- 定期更新electron和electron-builder到最新稳定版
- 保留每个平台的构建日志用于调试

### 风险6: 更新服务器不可用
**影响**: 所有用户无法检查或下载更新

**缓解策略**:
- 使用高可用服务（GitHub Releases有GitHub的SLA保障）
- S3方案配置多区域复制
- 实现fallback机制：主服务器失败时切换备用服务器
- 监控更新服务器可用性（UptimeRobot等）
- 错误处理：服务器不可用时不阻塞应用正常使用

**多服务器配置**:
```javascript
const updateServers = [
  'https://github.com/your/repo/releases',
  'https://updates.yourapp.com',
  'https://backup-updates.yourapp.com'
];

async function checkForUpdates() {
  for (const server of updateServers) {
    try {
      autoUpdater.setFeedURL({ url: server });
      await autoUpdater.checkForUpdates();
      break;  // 成功则退出循环
    } catch (err) {
      log.warn(`Failed to check updates from ${server}:`, err);
    }
  }
}
```

### 风险7: Windows SmartScreen或macOS Gatekeeper阻止应用
**影响**: 用户看到安全警告，可能放弃安装

**缓解策略**:
- Windows：必须使用EV证书或Azure Trusted Signing
- macOS：必须完成公证（Notarization）
- 积累"信誉"：持续使用同一证书签名多个版本
- 提供详细的安装指南，说明如何通过安全警告
- 在官网提供SHA256校验值供用户验证
- 考虑Microsoft SmartScreen信誉计划

### 风险8: 多渠道版本混乱
**影响**: Beta用户错误收到Production更新，或反之

**缓解策略**:
- 严格遵守版本号规范（1.0.0 vs 1.0.0-beta.1）
- 在应用界面显示当前渠道和版本
- 测试渠道切换逻辑（beta -> latest升级）
- CI/CD中根据tag自动识别渠道
- 文档明确说明各渠道的区别和切换方法

---

## 六、总结与建议

### 推荐技术栈（2025年）

**打包与更新**:
- electron-builder 24.x + electron-updater 6.x
- 版本管理：语义化版本（SemVer）
- 多渠道支持：latest / beta / alpha

**代码签名**:
- Windows: Azure Trusted Signing（$10/月，最简单）
- macOS: Apple Developer Program（$99/年） + API Key公证
- 避免传统EV证书的USB令牌复杂度

**CI/CD**:
- GitHub Actions矩阵构建（macOS、Windows、Linux原生）
- 自动化测试集成
- Draft release发布，人工验证后公开

**更新服务器**:
- 开源项目：GitHub Releases（免费、可靠）
- 商业项目：S3 + CloudFront（可控、快速）
- 企业项目：自建Nucleus或Electron Release Server（审计、私有）

**Beta测试**:
- 版本号区分渠道（x.x.x-beta.x）
- 分阶段发布（10% -> 100%）
- 独立的Beta测试用户组

### 实施路线图

**第一阶段（1-2周）: 基础设置**
1. 配置electron-builder和package.json
2. 申请代码签名证书（Windows + macOS）
3. 设置GitHub Actions基础工作流
4. 实现基本的自动更新检测

**第二阶段（1周）: 代码签名集成**
1. 配置Windows签名（Azure Trusted Signing）
2. 配置macOS签名和公证
3. 在CI/CD中集成签名流程
4. 本地和CI测试签名成功

**第三阶段（1周）: 自动更新完善**
1. 实现完整的更新UI
2. 添加下载进度和错误处理
3. 实现重试和回滚机制
4. 配置差异更新

**第四阶段（1周）: Beta渠道和测试**
1. 配置多渠道支持
2. 设置分阶段发布
3. 建立Beta测试流程
4. 编写发布检查清单

**第五阶段（持续）: 监控和优化**
1. 集成崩溃报告（Sentry）
2. 监控更新成功率
3. 优化差异更新效果
4. 根据反馈改进流程

### 学习资源

**官方文档**:
- electron-builder: https://www.electron.build
- electron-updater: https://www.electron.build/auto-update
- Electron官方: https://www.electronjs.org/docs

**代码签名**:
- Apple Developer: https://developer.apple.com/developer-id/
- Azure Trusted Signing: https://azure.microsoft.com/products/trusted-signing
- @electron/notarize: https://github.com/electron/notarize
- @electron/windows-sign: https://github.com/electron/windows-sign

**CI/CD**:
- GitHub Actions: https://docs.github.com/en/actions
- action-electron-builder: https://github.com/samuelmeuli/action-electron-builder

**社区资源**:
- Electron Forge: https://www.electronforge.io
- Awesome Electron: https://github.com/sindresorhus/awesome-electron

---

## 附录：快速参考

### 常用命令
```bash
# 本地构建
npm run build

# 构建特定平台
npm run build:win
npm run build:mac
npm run build:linux

# 发布（需要配置publish）
npm run release

# 生成ASAR
npx asar pack app app.asar

# 检查macOS签名
codesign -dv --verbose=4 YourApp.app
spctl -a -vv YourApp.app

# 检查Windows签名
signtool verify /pa YourApp.exe

# 手动公证（macOS）
xcrun notarytool submit YourApp.dmg --keychain-profile "AC_PASSWORD" --wait
xcrun stapler staple YourApp.dmg
```

### 环境变量速查
```bash
# macOS
APPLE_ID=your@email.com
APPLE_APP_SPECIFIC_PASSWORD=xxxx-xxxx-xxxx-xxxx
APPLE_TEAM_ID=XXXXXXXXXX
# 或
APPLE_API_KEY=XXXXXXXXXX
APPLE_API_ISSUER=xxxxxxxx-xxxx-xxxx-xxxx-xxxxxxxxxxxx

# Windows (Azure Trusted Signing)
AZURE_TENANT_ID=your-tenant-id
AZURE_CLIENT_ID=your-client-id
AZURE_CLIENT_SECRET=your-client-secret

# Windows (传统证书)
WIN_CSC_LINK=path/to/cert.pfx
WIN_CSC_PASSWORD=your-password

# GitHub
GH_TOKEN=your-github-token
```

### 故障排查

**macOS公证失败**:
```bash
# 检查公证历史
xcrun notarytool history --keychain-profile "AC_PASSWORD"

# 获取详细日志
xcrun notarytool log <submission-id> --keychain-profile "AC_PASSWORD"
```

**Windows签名失败**:
- 检查证书有效期：`certutil -dump certificate.pfx`
- 验证HSM连接
- 确认Azure凭证正确

**自动更新不工作**:
- 检查latest.yml是否生成
- 验证publish配置
- 查看electron-log日志
- 确认应用已签名

---

**文档版本**: 1.0
**最后更新**: 2025-11-07
**适用于**: Electron 28+, electron-builder 24+, electron-updater 6+
