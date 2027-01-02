# ASTRA Kids 手机语音试飞 R3

[直接体验](https://astra-kids-flight-test.trustworthysorbet4.chatgpt.site/) · [TapTap H5 测试包](../release/ASTRA-Kids-Mobile-R3.zip)

请先由成人在手机系统浏览器测试。点麦克风，选择实时英语对话，输入家庭测试码，阅读并确认语音处理方式，再允许麦克风。测试码请向项目维护者索取。建议使用耳机。勾选慢说模式可给句中停顿多留时间。

1. 等 Pip 主动提问，试说 “我想去 the Moon” 和 “带我去 Jupiter”，核对英文语音、字幕及导航。
2. 试着在 Pip 回答中开口打断，飞行中说 “Stop”。短词转写可能出错，可随时使用屏幕停止键。
3. 切后台再返回，确认需重新开麦。拒绝权限时检查触控导航。可选练习册只在本设备保存最近 100 条练习记录，可清除。默认不保存练习记录。
4. 在 TapTap 测试环境上传原 ZIP，根目录为 index.html。宿主须支持 HTTPS 麦克风授权和到 wss://astra-kids-flight-test.trustworthysorbet4.chatgpt.site/voice 的 WebSocket。若宿主限制录音，使用独立体验页。尚未通过 TapTap 真机验收。

## 维护

在项目根目录安装锁定依赖，执行 `node build.cjs` 和 `node mobile/build.cjs`，需要 zip。前端入口在 mobile/out/index.html，打包文件在 release。部署自己的网关前修改 device.js 的 endpoint 并重新构建。mobile/out/worker.mjs 为 Worker 入口，需绑定 D1 为 DB，并在服务端配置 BAILIAN_KEY、BAILIAN_SPACE 和 FAMILY_PASS。禁止把值写入仓库或客户端。

网关使用北京区 qwen-audio-3.1-realtime-flash。家庭测试共用每天 100 轮上限，主动提问和中断的轮次也占用次数。单连接最多 24 轮，空闲约 90 秒关闭。北京时间 2027 年 1 月 25 日零时起拒绝新轮次，额度提前用完也会停止。网关数据库仅存每日次数。应用中成本为估算，实际结算看百炼账单。
