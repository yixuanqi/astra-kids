# ASTRA Kids · 0.1.0

独立的儿童天文口语实验。五个天体的外观、距离和飞行时间为示意。原型用于成人先行测试。仅 C 已用合成音频验证，未验证真实儿童语音。

## R7.10 土星语音家庭测试

[试玩](https://astra-kids-flight-test.trustworthysorbet4.chatgpt.site/) · [使用与隐私说明](mobile/README.md) · [TapTap 自测包](release/ASTRA-Kids-TapTap-R7.zip) · [R6.1 对照](https://astra-kids-flight-test.trustworthysorbet4.chatgpt.site/r6) · [R5 对照](https://astra-kids-flight-test.trustworthysorbet4.chatgpt.site/r5) · [R7 回归](mobile/qa/R7.md)

拖动飞船，进入光环，抓取并转动冰块。监护人可选择授权云端学习档案。无需绑定也可触控探索。

## R4 手机与 Pad 自测

[打开 R4 对照](https://astra-kids-flight-test.trustworthysorbet4.chatgpt.site/r4) · [下载 TapTap H5 测试包](release/ASTRA-Kids-TapTap-R4.zip) · [测试说明](mobile/README.md)

实时语音需要家庭测试码。请家长先行测试，麦克风授权后可用中英文混说。仅供自测，未提交审核。[R3 对照包](release/ASTRA-Kids-Mobile-R3.zip)

## 早期静态 H5 体验版

[下载 H5 测试包](https://github.com/yixuanqi/astra-kids/raw/refs/heads/main/release/ASTRA-Kids-H5.zip) · [静态页面入口](docs/index.html)

浏览器指令、触控、键入与英文朗读可用于设备兼容性验证。麦克风与语音能力依赖宿主。此包不包含百炼服务或密钥。构建后执行 `node package-h5.cjs` 生成 docs 和 release 目录，需要 zip。GitHub Pages 发布源为 main 的 /docs。此包尚未提交 TapTap。

## 试玩

下载 main 分支 ZIP，解压后直接打开 ASTRA-Kids.html。用鼠标拖动天体，点击下方天体启航。点击「听 Pip 说」使用系统语音。指令框支持 Go to Mars、我想去 Moon、Stop、Closer。浏览器模式仅做有限指令及朗读，可能受麦克风、网络、系统语音包及浏览器限制。建议佩戴耳机。

## 真实双向语音

需要 Node.js 22+、北京地域百炼权限和计费账户。Windows 用户双击 Start.cmd，选择保存在项目目录以外的北京百炼原始 CSV。取消选择可使用浏览器模式。不会将密钥写入工程或浏览器。也可以在本机安全设置 DASHSCOPE_API_KEY，切勿写入源码、截图、聊天或公开 CI。并设置 DASHSCOPE_WORKSPACE_ID 以启用业务空间专属地址。其他系统执行 npm install --ignore-scripts 再 npm start。打开 http://127.0.0.1:8176/ 。设置里选择路线，阅读提示并开麦。

- C 使用 qwen-audio-3.1-realtime-flash，仅在有业务空间 ID 时可选。使用前核查百炼赠送额度及到期日，建议为此模型设置用完即停。程序无法保证始终免费。新版本默认锁定 A/B 推理，只有主动在服务器端设置 ASTRA_ENABLE_AB=1 后才能使用 A/B。C 不参加双路对照。
- A 使用 qwen3.5-omni-flash-realtime，配置工作空间后使用 qwen3.8-omni-flash-realtime。语音直接交给多模态模型，另取输入转写执行飞行指令。
- B 使用 qwen3-asr-flash-realtime、qwen3.7-flash 和 qwen3-tts-flash-realtime。先拿完整短句再流式播报。
- 每轮重建连接，携带最多四轮近期文本。通话靠本机音量阈值切分，约 1 秒停顿后提交，单轮约 13 秒。开麦问候、到达追问和空闲提问由事件触发。开始说话时清空旧音频并断开旧请求。噪音和扬声器回声可能误触发。浏览器模式仅依赖浏览器语音事件。
- 两条路线的飞行控制共享有限指令解析，模型只负责回复。可能出现回复与动作不一致。A 的转写也使用 ASR 服务，两列不能解释为两个独立识别模型排名。

## 对照实验

同句对照默认关闭。启用后同一段 16 kHz PCM 发给两套服务，费用叠加。只有主路线播音、操纵飞船和产生主动提问。建议先关闭主动提问测试单句，再单独开启测互动。切换主路线重复一轮。等待两边完成后再打开练习册。关闭麦克风、切换页面或插话会取消未完成的请求。

1. 成人先测试英文单词、混说、句中停顿、播报中插话、否定句与环境噪声。运行 node text-test.cjs --export 可生成 200 项合成文字提示，含大小写和标点变体。它们只测试解析器，不是 200 段录音。
2. 由听见原话的成人标记正确或听错。未识别轮也应记为听错。分开记录是否误飞、提问是否合适与孩子是否主动表达。不要把 ASR 听错当成发音缺陷。
3. 练习册显示人工核对的正确数/已核对数，按路线聚合 P50/P95。JSON 中 pair 关联相同输入，first 为最后语音帧至首音频包，ms 为主路线至预计排播。仅比较都有 first 的对应轮，同时报告缺失和中断。浏览器路线缺少可靠的语音结束事件时不计延迟。
4. C 按北京公开价估算抵扣前费用，文本输入、音频输入及音频输出分别为 1.5、6 和 12 元/百万 Token，不含单独转写。A 根据返回的分模态用量，B 根据上传时长、文本用量与合成字符估算人民币费用。未计可能的独立转写、取整、折扣、失败和中断消耗。按独立测试时段和模型与百炼实际账单核对。账单才是最终费用。

## 数据与练习

未主动勾选保存时只在会话内展示。保存后最近 100 条含文本及统计，存于当前浏览器。每个孩子建议使用独立浏览器配置。可标记「再练」，听示范并跟读。对转写不确定时请先核对。清空会删除本机记录，已导出的 JSON 请自行妥善保管。不要向 GitHub 上传测试记录。应用不持久化录音，语音供应商的处理及留存须单独核查。未完成监护人授权、服务商数据处理核查和儿童内容安全验证前请限成人测试。

## 构建与测试

npm install --ignore-scripts，npm run build，npx playwright install chromium，npm test。另运行 node text-test.cjs 和 node gateway-test.cjs。CI 无云端凭据。浏览器回归只验证画面、文字路由、界面与开麦确认。

原版 ASTRA v0.32.0 固定提交 bf37ffd71b7c7a7048bbcaaf9e8aa372edf241f3，仅提取 src/rocket.mjs 为 src/rocket.js，保留原注释并移除模块导出。Three.js r164 MIT 许可随单文件分发。原版存档、世界和发布流程无依赖。

