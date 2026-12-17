# 制作与来源

本项目受 [pei711/xmu-kart](https://github.com/pei711/xmu-kart) 的校园竞速题材和浏览器实现思路启发。游戏代码、赛车、角色和场景独立制作。项目不包含厦园飞车的源代码、角色或美术素材。

## 地图数据

© [OpenStreetMap contributors](https://www.openstreetmap.org/copyright)，通过 [OpenFreeMap](https://openfreemap.org/) 和 © [OpenMapTiles](https://openmaptiles.org/) 提供。
[data/south.json](data/south.json) 以及路线预览和游戏中包含的衍生数据库按 [Open Database License 1.0](https://opendatacommons.org/licenses/odbl/1-0/) 提供。地图许可仅针对地图数据。

原始资料为 OpenFreeMap 2026-12-14 批次的 z14 矢量瓦片，校园边界参考 [OSM way 300917756](https://www.openstreetmap.org/way/300917756)。局部原点为东经 113.293°、北纬 23.100°，单位米，X 向东、Z 向南。建筑轮廓、水体、绿地、路网已裁剪和简化。赛道控制点经手工调整，已闭合的中心线首尾同点。设计宽度为 10 米，无法反映实际通行条件。

## 建筑资料

- [中山大学校园地图册 · 广州校区南校园篇](https://cse.sysu.edu.cn/node/1343)
- [中山大学数字报 · 逸仙路](https://xiaobao.sysu.edu.cn/index.aspx?conid=4774)

仅作为地标与校园环境的参考，未打包校方照片或地图图像。

## 技术

[Three.js](https://threejs.org/) 采用 MIT 许可，见 [THREE-LICENSE.txt](THREE-LICENSE.txt)。构建工具为 esbuild，浏览器验收使用 Playwright Core。


## 地标造型参考

- 中山大学文献与文化遗产管理部的[怀士堂建筑介绍](https://wgb.sysu.edu.cn/article/194)和[马丁堂、惺亭介绍](https://wgb.sysu.edu.cn/article/203)。
- [南校园建筑照片](https://news.ifeng.com/c/8eSFifK7Elr)用于确认怀士堂入口、双塔山墙和窗格比例。游戏内建筑由几何体、手写网格和程序化纹理构成。
- 仓库展示图和预览片段均为本游戏运行画面。预览由测试驾驶输入生成，剪辑了不同赛道和不同圈次的片段。

## v0.2.0 康乐园环境更新

[14 个点位的校对记录](docs/campus.md) 列出了本版所用的航拍、校报、建筑资料及现场照片。它们只用于核对轮廓与场景关系。校训草坪的圆形标志、建筑题字、植物和材质均为程序绘制，属于游戏中的简化表现。
