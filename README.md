# 小爱机 iOS 网页版

本分支专为 iPhone / iPad Safari 使用，从 Android main 分支独立维护。保留网页聊天、记忆、角色、睡眠设置、虚拟社交、游戏和站内消息中心；不提供 Android 无障碍、应用锁、真实手机办事、跨应用屏幕共享、系统悬浮窗和 Android 后台常驻服务。

## 构建与使用

`node tools/build-web.cjs --preview` 生成 `app/build/web-preview/`。通过 HTTPS 静态站点提供该目录，使用 Safari 打开并添加到主屏幕。也可从本分支 Actions 下载 Web 构建产物。此版本不是签名 IPA，不能直接作为 App Store 安装包。

原有角色和聊天数据可通过应用的 JSON 备份导入。Android 历史办事卡片只读，导入的旧权限不能恢复手机操作。网页在后台可能被 iOS 暂停；系统推送、后台主动消息、原生语音录音、Live2D 原生模型导入等需要另外实现并在真机验证。

模型 API 需允许网页跨域访问（CORS）；不应把 API Key 写入公开仓库。部署前确认素材授权，建议私人 HTTPS 部署。

Android 版仍在 main 分支；本分支只构建 Web 产物，不构建 APK。
