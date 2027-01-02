# ASTRA Kids 语音延迟第二轮实测

对照 45ab83f 与 273299e，均运行本地 Chromium 3D 页面，经同一测试环境的网络代理直连百炼北京 qwen-audio-3.1-realtime-flash。使用虚拟麦克风、真实推理。没有使用儿童录音。样本由 eSpeak NG 合成，重新生成的 7 个 PCM 已逐字节核对上轮输入。

## 首包与用量

单位为毫秒。每列一次开麦，关闭主动提问。首包从最后一个有声帧到浏览器收到首段回复音频，含断句，不含扬声器输出。除 Stop 紧接在上句后，其余句前均留出 4.5 秒。未计入开麦前的准备时间。冷连接、连续抢话和网络抖动可能导致额外等待。

|原话|上轮版本复测|本版第一次|本版第二次|
|---|---:|---:|---:|
|Go to Mars|2269|1161|953|
|Stop|4219|1185|1092|
|我想去 the Moon|1495|1108|979|
|带我去 Jupiter|1908|1086|988|
|Why is Mars red|1683|1069|1182|
|靠近一点|1837|1030|940|
|I want … to go to Saturn|1440|1019|1000|
|首包 P50|1837|1086|988|
|首包最大值|4219|1185|1182|
|严格低于 1 秒|0/7|0/7|4/7|
|模型响应 usage.total_tokens 合计|1462|1254|1255|
|七轮标价估算（元）|0.0040065|0.0041985|0.0042330|

两组共 14 句的首包中位数为 1049.5 ms，其中 4 句严格低于 1 秒。断句等待中位数 188 ms，提交至网关收到首音频中位数 827.5 ms。两者分开统计，另有本机传递与调度耗时。旧版只复测一组，新版两组，结果无法推断儿童真实口语准确率或生产环境延迟分布。

分组按返回 usage 估算，人民币每百万 Token 按文本输入 1.5、音频输入 6、音频输出 12 计算，伴随音频的输出文字不重复计费。不含未返回用量的打断轮、其他试验和额外服务，最终结算以百炼为准。[百炼价格表](https://help.aliyun.com/zh/model-studio/model-pricing)

## 会话与控制

每次复测均验证 7 轮共用一个网关连接标识，序号 1 至 7，后续轮次沿用同一个上游 WebSocket。切换星球更新场景信息。保留最近两轮云端上下文，最多 24 轮后新开连接，空闲 80 秒释放。关麦、隐藏页面和打断生成中的回复会清理连接，避免旧回复串入下一轮。网络在首次握手前重置时最多重试一次，已经上传的语音不自动重发。

默认短句开头停顿保留 960 ms，较长语段静音 192 ms 后提交。飞行期间开口会先暂停，短促打断静音 128 ms 后提交。慢说模式和跟读保留 1152 ms，适合经常在句中停下想词的孩子。快速模式仍可能切断较长句中间的自然停顿。

### 两次浏览器逐句记录

|原话|转写 1|回复 1|转写 2|回复 2|
|---|---|---|---|---|
|Go to Mars|Go to Mars.|Let's look at Mars!|Go to Mars.|Flying to Mars now!|
|Stop|啊。|Stop!|啊。|Stop!|
|我想去 the Moon|我想去The Moon。|Let's fly to the Moon!|我想去The Moon。|Let's fly to the moon!|
|带我去 Jupiter|带我去Jupiter。|Let's fly to Jupiter!|带我去旧皮市。|Let's fly to Jupiter!|
|Why is Mars red|Why is Mars red?|Rust makes Mars red.|Why is Mars red?|Mars has rusty iron.|
|靠近一点|靠近一点。|Take a closer look!|靠近一点。|Take a closer look!|
|I want … to go to Saturn|I want to go to Saturn.|Saturn has beautiful rings!|I want to go to Saturn.|We are flying to Saturn!|

两组按语义人工核对原始转写分别为 6/7 和 5/7。旧版本轮复测为 5/7。第二组 Jupiter 的回复提到目的地，但转写未命中，实际未导航。Stop 两次均转成语气词，Pip 均回应 Stop!，界面分别在 188 和 184 ms 结束飞行。这个时间代表检测到开口后暂停，其他话也会触发暂停。

停止动作、模型确认和转写准确率分别记录。只有短音频、无明确本地指令且回复严格匹配白名单才标记短词推断。推断结果不自动导航，不进入跟读抽题。另用独立合成短词做网关回放，Wait、Pause、停一下的原始转写正确，Stop、Mars、Moon、Go 存在误听。把 Stop 热词权重提到 50 也没有解决。曾试过要求复述所有单词，导致火星知识问题被简化成一个单词，已舍弃。

## 复现

离线检查执行 `node latency-test.cjs`。本机安装 Python 的 espeakng-loader 0.2.4、Playwright、Chromium 和 FFmpeg，执行 `python voice-samples.py samples` 生成同组音频。短词组可用 `python voice-samples.py short --short`。目录必须尚不存在。

确认百炼额度后启动本机网关，以下命令会将目录中的音频发给百炼，可能产生费用。请只用合成音频。第一条为浏览器对照，可连接两版网关。第二条仅用于新版网关，固定等待 768 ms 模拟断句，不能与浏览器延迟直接混算。

```sh
python browser-replay.py samples --send-synthetic-to-bailian
node multi-replay.cjs samples --send-synthetic-to-bailian
```


## 补充试验

- 慢说模式给第 6 号样本句中额外插入 200 ms 静音，原始合成拼接间隔由 650 ms 延长到 850 ms。结果整句到达，意图 fly:4，首包 2019 ms。
- 首个 PCM 块发送后强制断开本机连接，麦克风保持开启。再次说“我想去 the Moon”后恢复导航，首包 4413 ms。这是重连冷启动，未混入正常七轮。
- 在 Pip 主动提问期间注入“带我去 Jupiter”，界面 249 ms 后停止播放，首包 1173 ms。此次也发生目的地漏识别，画面仍在 Saturn。后续自动提问提到了 Jupiter，场景与模型对话可能不同步。应继续验证目的地确认流程。
