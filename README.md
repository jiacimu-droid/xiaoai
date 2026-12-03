# 小爱机 iOS 版

本分支专为 iPhone / iPad 原生 WebView 与 Safari 使用，从 Android main 分支独立维护。保留网页聊天、记忆、角色、睡眠设置、虚拟社交、游戏和站内消息中心；不提供 Android 无障碍、应用锁、真实手机办事、跨应用屏幕共享、系统悬浮窗和 Android 后台常驻服务。

## 在线网页版

GitHub Pages 默认网址为 https://jiacimu-droid.github.io/xiaoai/ 。只有 **Publish XiaoAi iOS Website** 部署成功后才可访问。首次启用如遇权限限制，请在仓库 Settings → Pages → Build and deployment → Source 选择 GitHub Actions。若 github-pages 环境限制分支，将 ios 加入允许部署的分支。后续推送 ios 自动更新网站。Safari 中可通过分享菜单添加到主屏幕。各用户自行配置模型 API；站点本身不提供模型额度。注意备份本地数据，且模型服务须支持 HTTPS 和该网页来源的 CORS。

## 构建与使用

`node tools/build-web.cjs --preview` 生成 `app/build/web-preview/`。通过 HTTPS 静态站点提供该目录，使用 Safari 打开并添加到主屏幕。也可从本分支 Actions 下载 Web 构建产物。网页产物不属于 IPA。原生 IPA 构建见下节。

原有角色和聊天数据可通过应用的 JSON 备份导入。Android 历史办事卡片只读，导入的旧权限不能恢复手机操作。网页在后台可能被 iOS 暂停；系统推送、后台主动消息、原生语音录音、Live2D 原生模型导入等需要另外实现并在真机验证。

模型 API 需允许网页跨域访问（CORS）；不应把 API Key 写入公开仓库。部署前确认素材授权，建议私人 HTTPS 部署。

Android 版仍在 main 分支；本分支构建 Web 与 IPA，不构建 APK。

## 原生 iOS IPA 构建

使用 Capacitor 7.4.4（WKWebView）复用本分支网页核心，App ID 固定为 `com.xiaoai.ios`。GitHub Actions 的 **Build XiaoAi iOS IPA** 在 ios 分支更新后使用 macOS/Xcode 编译 arm64 真机程序并输出 `XiaoAi-iOS-unsigned.ipa`。未签名包不能直接安装，需通过合法的个人签名工具或开发者签名安装。

如需自动生成已签名的真机包，在仓库 Settings → Secrets and variables → Actions 添加 `IOS_CERTIFICATE_BASE64`（Apple Development 或 Distribution 证书及私钥导出的 p12，base64）、`IOS_CERTIFICATE_PASSWORD`、`IOS_PROFILE_BASE64`（匹配 App ID 且包含测试设备 UDID 的 development/ad hoc profile，base64）。不要将证书或密码放入源码。工作流将额外输出 `XiaoAi-iOS-signed.ipa`，只适用于描述文件允许的设备；不是 App Store 发布包。未配置签名不阻止未签名构建。

本机 macOS 构建：安装 Node 22、Xcode、Python Pillow，执行 `npm install && bash tools/ios/prepare.sh && bash tools/ios/package.sh unsigned`。生成的 ios/ 工程与构建目录均为派生文件。iOS 原生外壳使用独立 WebView 存储；网页旧数据须通过 JSON 导入迁移。模型 API 需支持当前 WebView 的跨域来源；没有打开全局 HTTP 代理，以保留现有 fetch 行为。真实设备上的聊天、存储、音频、文件导入导出和游戏表现仍需验证。
