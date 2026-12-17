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
| [src/input.js](../src/input.js) | 键盘与多点触控 |
| [src/audio.js](../src/audio.js) | Web Audio 合成引擎、轮胎和提示音 |
| [src/storage.js](../src/storage.js) | localStorage 中的设置、按路线与模式保存的最佳用时 |

## 坐标与计时

- [data/south.json](../data/south.json) 的平面坐标以米为单位，正 X 指东、正 Z 指南。Three.js 中正 Y 向上。所有校园道路均为平面近似，跳台单独计算竖向运动。
- `centerline` 首尾同点，已完成弯道圆角处理。`course.sample(s, d)` 沿中心线走 s 米，再向车手右侧平移 d 米。每 0.5 米左右缓存一次位置和方向，跨起终点自动回绕。比赛使用 `course.road(s, d)` 把横向车道位置乘以 0.72，车体、道具、镜头随之适配，纵向里程仍按原中心线计算。
- `s` 在发车区为负数，比赛过程中持续累加。排名按已冲线者的时间和未冲线者的里程决定。计时从发车信号开始，起步到计时线的时间计入第一圈。
- 渲染使用浏览器动画帧，模拟每步 1/120 秒。后台切换会暂停比赛。车手的最佳单圈轨迹以每秒约 10 次写入计时赛记录，重赛时插值显示。修改路线几何或物理参数时应考虑更新存档版本。
- `course.pads` 每条记录依次为里程、横向偏移和一个可选的跳台标志。普通加速带为绿色，跳台为橙色。跳台有独立的斜面、起跳速度、重力、回弹和车身俯仰。

## 修改赛道时

1. 先在地图里调整控制点，再更新闭合的 `centerline` 和按折线计算的 `lengthM`。游戏消费的是已平滑的中心线，单改控制点不会改变行车路线。
2. 路线图使用 `markersM`。比赛画面使用 `config.js` 里的里程和路段名对 `sectors`，按升序标出地名切换点。检查加速带、跳台和道具箱的里程。
3. 在 `art/track.js` 更新路牌、铺装分界和入弯提示。新增精细建筑时，检查 `data/south.json` 的 `landmarks` 与 `art/heritage.js` 的 `anchors`，避免给同一位置重复生成普通楼体。
4. 运行物理和浏览器测试。检查急弯、路边视角、架空门和高位追车画面。对照校园实景再校正树木密度、建筑立面和比例。

## 南校园场景

- [walk.js](../src/walk.js) 记录各个观察点的相机、目标、视野角及操作。切换漫游时隐藏比赛组件，复用同一校园和日照。
- [campus.js](../src/art/campus.js) 同时索引两条路线，树木、路灯和设施布置时避开两个行车范围。[grove.js](../src/art/grove.js) 生成树干和叶簇，[lightmaps.js](../src/art/lightmaps.js) 给路面与草地提供同一份树荫分布。[streets.js](../src/art/streets.js) 放置路灯、停车点和路牌等细节。
- [axis.js](../src/art/axis.js)、[landmarks.js](../src/art/landmarks.js)、[heritage.js](../src/art/heritage.js) 负责中轴景观、红楼与西侧建筑，[east.js](../src/art/east.js) 负责东区。高清模式仅在接近园东湖且水面可见时绘制反射，流畅模式关闭反射和实时阴影。
- [场景与实景的对照说明](campus.md) 包括重点照片来源及取舍。修改建筑或植被后要复看漫游点位和比赛路段，避免遮挡地标。

## 验收

```sh
npm ci
npm test
npm run test:browser
```

`npm test` 在 Node.js 中验证闭合取样、六车比赛、三名玩家车手的计时赛、影子车、道具、起步、漂移和跳台等。模拟驾驶的用时只能用于回归对照。

`npm run test:browser` 会先验证正式包，再单独生成 `artifacts/qa.html`。测试入口不在交付文件中。Playwright 使用临时浏览器配置与离线网络模式，首选本机 Edge，其次 Chrome。可通过环境变量 `BROWSER` 指定浏览器通道。截图写到 `artifacts/`，触屏通过移动视口和多点触控事件模拟。

[场景检查](../tests/clearance.mjs) 横切校园网格，检测车身和镜头所在高度是否被校园障碍侵入。检查高度为 0.31、0.92、1.66、2.24、3.96、4.90 米，横向留空范围随车身或镜头宽度变化。路沿、道具与跳台属于赛道本身，另由规则测试和代表画面验收。离散取样不保证每一帧都没有遮挡。

需要本机浏览器预览时运行 `npm start`。服务器仅绑定 127.0.0.1，默认端口 4173，可通过环境变量 `PORT` 指定。修改代码后重新运行构建。双击离线文件无需服务器。

