# 中大飞车开发说明

游戏以南校园两条环线为基础。路线、场景和比赛逻辑分别维护，运行时不访问地图服务。地理数据来源和使用说明见 [CREDITS](../CREDITS.md)。

## 从入口读代码

| 入口 | 职责 |
| --- | --- |
| [scripts/build.mjs](../scripts/build.mjs) | esbuild 打包、样式与 Three.js 许可内嵌、生成离线文件 |
| [src/main.js](../src/main.js) | 首页、倒计时、比赛、暂停、结算和设置状态切换 |
| [src/course.js](../src/course.js) | 里程、方向、横向偏移、曲率、所在区域 |
| [src/config.js](../src/config.js) | 圈数、路段名、加速带、道具箱与车手特性 |
| [src/race.js](../src/race.js) | 固定步长模拟、电脑车手、弯道阻力、漂移、碰撞、道具、影子车采样 |
| [src/view.js](../src/view.js) | 组装相机和场景、裁剪可见对象、渲染与资源释放 |
| [src/art/](../src/art/) | 校园、重点地标、路面、植被、车手、车辆和特效 |
| [src/hud.js](../src/hud.js) | 小地图、名次、圈数、速度、蓄力与道具反馈 |
| [src/campus-plan.js](../src/campus-plan.js) | 楼号、地标坐标、运动区范围、步道和中轴局部坐标 |
| [src/cartography.js](../src/cartography.js) | 地图底图、导览牌、雷达地物与数据导出 |
| [src/atlas.js](../src/atlas.js) | 选车页、暂停菜单和路线图共用的地图交互与标注 |
| [src/input.js](../src/input.js) | 键盘与多点触控 |
| [src/audio.js](../src/audio.js) | Web Audio 合成引擎、轮胎和提示音 |
| [src/storage.js](../src/storage.js) | localStorage 中的设置、按路线与模式保存的最佳用时 |

## 坐标与计时

- [data/south.json](../data/south.json) 的平面坐标以米为单位，正 X 指东、正 Z 指南。Three.js 中正 Y 向上。所有校园道路均为平面近似，跳台单独计算竖向运动。
- `centerline` 首尾同点，已完成弯道圆角处理。`course.sample(s, d)` 沿中心线走 s 米，再向车手右侧平移 d 米，跨起终点自动回绕。`course.road` 与 `sample` 引用同一函数。常规主路半宽为 3.6 米，分岔和交会处看 `course.surface` 的左右边距。
- [circuit-line.js](../src/circuit-line.js) 在参考中心线上按里程和横向偏移拟合弯道。每段与原路线的位置和切线相接，按新弧长建立 `course.station(参考里程)`。赛道总长为 `course.length`，原长为 `course.surveyLength`。地图导出中的 `courses[].centerline` 存放新路线，原数据保存在同项的 `survey`。
- `course.raceScale` 仍为 0.72，用于追车镜头。比赛中整车和车手等比缩放到模型坐标的 0.28，选车展示保留原尺寸。轮胎转速按实际半径计算。车际碰撞半宽 0.30 米、半长 0.345 米，路边与辅助转向沿用同比缩小的侧滑余量。
- 碰到路沿时，朝向路沿的速度分量不超过 2 米/秒则沿切线滑行。超出部分每米/秒回弹 0.0035 弧度，上限 0.028 弧度。碰后同侧辅助转向的衰减余量保留 18%，主动转向和碰撞扣速沿用原参数。
- 新路线使用 `south-5` 保存计时与回放。`south-4`、`south-3` 及更早的摘要为只读，旧回放不会被投射到新路面。
- `s` 在发车区为负数，比赛过程中持续累加。排名按已冲线者的时间和未冲线者的里程决定。计时从发车信号开始，起步到计时线的时间计入第一圈。
- 渲染使用浏览器动画帧，模拟每步 1/120 秒。后台切换会暂停比赛。计时赛通常每 4 步记一帧，状态变化、分路和冲线时额外采样，重赛时插值显示。修改路线几何或物理参数时应考虑更新存档版本。
- `tracks[].pads` 依次记录里程、横向偏移和可选的跳台标志，构建时换成以米为单位的 `course.pads` 对象。普通加速带为绿色，跳台为橙色。[flight.js](../src/sim/flight.js) 判定飞跃落点，预测线按相同的两个高度计算。渲染侧用 `roadPose` 定位坡面俯仰和腾空时的车底投影，落向下层时淡出上层玻璃及边梁。

## 修改赛道时

1. 调整弯道优先改 [circuit-line.js](../src/circuit-line.js) 中的偏移控制点。保持发车区、分路口和跳台接车区净空。新增节点要按原始参考里程排序，首末点的偏移为零。
2. 赛道路牌、地点和加速带的原始参考里程只转换一次。路面、方向提示、计时、雷达、复位、影子车和 [路线预览](../src/guide.js) 统一使用换算后的实际里程。
3. 在 `art/track.js` 更新路牌、铺装分界和入弯提示。新增精细建筑时，在 `campus-plan.js` 的 `sites` 里记录中心、底图索引和校方楼号。带索引的独立模型由 `anchors` 自动排除普通楼体。仅需命名的普通建筑加入 `mapPlaces`。
4. 运行物理和浏览器测试。检查急弯、路边视角、架空门和高位追车画面。对照校园实景再校正树木密度、建筑立面和比例。

## 南校园场景

- [texture-pack.js](../src/art/texture-pack.js) 汇集本地 WebP，构建时转为内嵌数据。启动时由 [textures.js](../src/art/textures.js) 一次解码，切换赛道时复用图像。法线和透明遮罩按线性数据读取，颜色图使用 sRGB。贴图来源见[制作与来源](../CREDITS.md#场景材质)。
- [finishes.js](../src/art/finishes.js) 负责瓦面与墙脚的质感，[frontages.js](../src/art/frontages.js) 为近处楼体补充入口和窗台，[glazing.js](../src/art/glazing.js) 处理随视角变化的玻璃高光。[water.js](../src/art/water.js) 提供水波着色、浅岸过渡、睡莲和喷泉水珠。
- [campus.js](../src/art/campus.js) 同时索引两条路线，树木、路灯和设施布置时避开两个行车范围。[grove.js](../src/art/grove.js) 生成树干和叶簇，[lightmaps.js](../src/art/lightmaps.js) 给路面与草地提供同一份树荫分布。[streets.js](../src/art/streets.js) 放置路灯、停车点和路牌等细节。
- [axis.js](../src/art/axis.js)、[landmarks.js](../src/art/landmarks.js)、[heritage.js](../src/art/heritage.js) 负责中轴景观、红楼与西侧建筑，[east.js](../src/art/east.js) 负责东区。高清模式仅在接近园东湖且水面可见时绘制反射，流畅模式关闭反射和实时阴影。
- [场景与实景的对照说明](campus.md) 包括重点照片来源及取舍。修改建筑或植被后要复看选车背景和比赛路段，避免遮挡地标。
- [academic.js](../src/art/academic.js) 管理教学楼与远景体量，[sports.js](../src/art/sports.js) 读取分区球场和泳池，[gardens.js](../src/art/gardens.js) 生成花坛、喷泉和北门，[planting.js](../src/art/planting.js) 管理林带与步道留空。
- 修改 [guide.html](../src/guide.html)、[guide.js](../src/guide.js) 或地图后运行 `npm run build`。构建会同步生成 `docs/circuits.html` 和 `dist/circuits.html`，不要直接修改成品中的内嵌数据。两份文件均能独立离线打开。

## 验收

```sh
npm ci
npm test
npm run test:browser
```

`npm test` 在 Node.js 中验证闭合取样、六车比赛、三名玩家车手的计时赛、影子车、道具、起步、漂移和跳台等。模拟驾驶的用时只能用于回归对照。

`npm run test:browser` 会先验证正式包，再单独生成 `artifacts/qa.html`。测试入口不在交付文件中。Playwright 使用临时浏览器配置与离线网络模式，首选本机 Edge，其次 Chrome。可通过环境变量 `BROWSER` 指定浏览器通道。截图写到 `artifacts/`，触屏通过移动视口和多点触控事件模拟。

[场景检查](../tests/clearance.mjs) 横切校园网格，检测车身和镜头所在高度是否被校园障碍侵入。检查高度为 0.31、0.92、1.66、2.24、3.96、4.90 米，横向留空范围随车身或镜头宽度变化。路沿、道具与跳台属于赛道本身，另由规则测试和代表画面验收。离散取样不保证每一帧都没有遮挡。

[校图检查](../tests/campus.test.mjs) 验证楼号、地标所在轮廓、两条轴线、场地和路段。校道取样只检测中心线。[地图浏览器检查](../tests/atlas.mjs) 读取实际场景的楼体位置和树根，检查地标定位、暂停后位置、触屏入口、路线播放和地图导出。

需要本机浏览器预览时运行 `npm start`。服务器仅绑定 127.0.0.1，默认端口 4173，可通过环境变量 `PORT` 指定。修改代码后重新运行构建。双击离线文件无需服务器。

