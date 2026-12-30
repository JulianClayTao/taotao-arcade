# taotao-arcade

用 JavaScript 和 Canvas 2D 开发的独立小游戏仓库。默认开发微信小游戏《千响》，沿用 `market` 标识和微信导入目录。试玩版使用预渲染的立体美术、实时弹射和粒子效果，资源与存档均在本地，无需搭建服务器，未接入广告或支付。

## 本地试玩

使用 Node.js 20 或更高版本。在仓库根目录运行

```sh
npm ci
npm run dev:wx
```

在微信开发者工具选择「小游戏 → 导入」，选中 `dist/wechat/market/`，使用测试号，选择「不使用云服务」。再次打开时选 `taotao-market`。在 [market](src/games/market/) 修改源码，保存 JS 后会自动更新微信包。如果模拟器没有刷新，点「编译」。替换图片后重启命令以复制素材。按 Ctrl+C 停止监听。`dist/` 是构建产物，直接修改其中的 `game.js` 会在下一次编译时被覆盖。

## 千响

在场内按住并拖动瞄准，松手发射。发球后再次按住并左右滑动移鼓。鼓边斜弹，鼓心接珠可额外蓄能。全场落空后按提示重新发射，每关默认有两次补发。右上角可暂停、继续、重开或返回首页，切后台时飞行中的对局自动暂停。

- **闯关模式** 开放六关，可任选。按右上方的目标击碎指定数量的风铃，或用有光环的铜珠敲响金钟。最后一关的大钟会左右摆动。
- **无尽模式** 铃阵不断补充并加速下降。守住红线，挑战最高分。
- **肉鸽模式** 五轮连续挑战，每轮开始从随机三项强化中选一项。强化与分数在本局内累积，重开后重新抽取。

发射和接回的铜珠带有光环。用它击中紫铃会散出六珠，击中黄铃会再生一珠。红铃引爆周围的风铃。蓄满千响后接珠，短时间内鼓面变宽，普通铃可穿透，碎铃得分翻倍。首页可查看玩法说明、切换音效。各模式成绩和静音偏好写入 `market` 存档的 `chimes` 字段，保留早期版本的 `best` 和 `fruit`。

[关卡与技能配置](src/games/market/config/levels.js) 使用每行 11 格的铃阵，`.` 留空。每个物理步按 1/120 秒推进，同屏最多 48 颗铜珠。[规则测试](tests/marketRules.test.js) 通过实际发射、接珠和碰撞验证各关。

## 小兔回家

示例《小兔回家》有 6 关。在步数用完前收齐所有萝卜并回到小屋。点击草地或萝卜会自动走最短路径，滑动棋盘或按方向键可走一格。池塘和花丛会挡路。用「撤回」退一步，用「重来」重置本关。

键盘支持 `Backspace` 撤回、`R` 重来、`Esc` 打开或关闭选关、`Enter` 确认结算。通关后记录每关最少步数，再次启动默认打开下一未通关关卡。存档按游戏和运行环境隔离，网页、离线文件与微信之间不互通。

## 构建

| 命令 | 用途 |
| --- | --- |
| `npm run dev` 或 `npm run dev:wx` | 构建并监听微信小游戏脚本，默认《千响》 |
| `npm run build:wx` | 直接生成 `dist/wechat/market/` |
| `npm run build` | 先检查代码和运行测试，再生成微信包 |
| `npm run build -- rabbit` | 单独构建微信小游戏《小兔回家》 |
| `npm run dev:web -- rabbit`、`npm run build:web -- rabbit` | 可选的原有网页调试和打包命令 |
| `npm test` | 测试关卡可解性、撤回、屏幕适配、模拟微信触摸、前后台切换和存档 |
| `npm run check:rules` | 检查格式、导入分组和排序、文件名长度 |
| `npm run format` | 按仓库配置格式化源码 |

## 微信小游戏

首次构建写入占位值 `touristappid`，导入时可选测试号。重新构建保留本款游戏的项目设置和已填入的 AppID。如果需要主动切换，在 PowerShell 当前会话指定对应游戏的 AppID，构建后清除环境变量，避免误用于其他游戏。

```powershell
$env:WX_APP_ID = '替换为微信小游戏 AppID'
npm run build:wx -- market
Remove-Item Env:WX_APP_ID
```

核对开发者工具显示的 AppID，依次测试点击、滑动、切后台再返回和通关重启。每款游戏有自己的导入目录，如 `dist/wechat/rabbit/`。构建只生成本地文件，不会上传或提审。无需在代码里写入 AppSecret 或上传密钥。

## 新增一款游戏

1. 在 [游戏清单](src/config/games.js) 中登记 `id`、`title` 和 `orientation`。使用唯一的英文目录名作为 `id`。
2. 新建 `src/games/<id>/index.js` 并导出 `createGame(storage, requestDraw, loadImage, createSound)`，参考[示例入口](src/games/market/index.js)。`loadImage('assets/图片名')` 异步加载本地图片。`createSound('assets/音频名')` 在支持音效的宿主上返回音效实例，由运行时管理停止和释放。规则和关卡数据分别放在游戏的 `utils/` 和 `config/`。
3. 用 `npm run dev -- <id>` 试玩，用 `npm run build -- <id>` 生成微信包。将 `<id>` 换成实际标识。省略时默认选择清单首项，每次只打包所选游戏。

[运行时](src/runtime/start.js) 管理帧调度、缩放、输入和存档。工厂返回的游戏实例遵循以下接口。

| 方法 | 约定 |
| --- | --- |
| `resize(view)` | 根据 `width`、`height` 和四边安全边距布局。坐标统一用逻辑像素，运行时已处理像素比 |
| `input(event)` | 接收 `tap`、`swipe` 或 `key`。点击带 `x, y`，滑动另带 `dx, dy`，键盘带 `key`。处理后返回 `true` 触发绘制 |
| `continuousInput` | 可选。设为 `true` 后以 `down`、`move`、`up`、`cancel` 代替 `tap` 和 `swipe`，每次只跟踪一根手指 |
| `draw(ctx, elapsed)` | 在 2D 画布绘制。`elapsed` 是距上一连续帧的毫秒数。动画未结束时返回 `true`，否则停止请求帧 |
| `hit(x, y)` | 可选。返回该点是否显示鼠标手形 |
| `suspend()` | 可选。切入后台时暂停对局，以便返回后由玩家手动继续 |
| `dispose()` | 可选。释放计时器和游戏自行订阅的资源 |

异步事件可调用 `requestDraw()` 刷新。`storage.load()` 返回已解析的存档或 `null`。`storage.save(data)` 接收可序列化的数据，写入失败时返回 `false`，游戏可以继续运行。

平台能力分别放在 [Web 适配器](src/platforms/web.js) 和 [微信适配器](src/platforms/wechat.js)。开发约定见 [AGENTS.md](AGENTS.md)。
