# 制作与来源

本项目受 [pei711/xmu-kart](https://github.com/pei711/xmu-kart) 的校园竞速题材和浏览器实现思路启发。游戏代码、赛车、角色和场景独立制作。项目不包含厦园飞车的源代码、角色或美术素材。

## 地图数据

© [OpenStreetMap contributors](https://www.openstreetmap.org/copyright)，通过 [OpenFreeMap](https://openfreemap.org/) 和 © [OpenMapTiles](https://openmaptiles.org/) 提供。
[data/south.json](data/south.json) 以及路线预览和游戏中包含的衍生数据库按 [Open Database License 1.0](https://opendatacommons.org/licenses/odbl/1-0/) 提供。地图许可仅针对地图数据。

原始资料为 OpenFreeMap 2026-12-14 批次的 z14 矢量瓦片，校园边界参考 [OSM way 300917756](https://www.openstreetmap.org/way/300917756)。局部原点为东经 113.293°、北纬 23.100°，单位米，X 向东、Z 向南。建筑轮廓、水体、绿地、路网已裁剪和简化。赛道控制点经手工调整，已闭合的中心线首尾同点。原数据的 10 米是早期设计值。当前游戏主路的常规可行驶宽度为 7.2 米，岔口和支路另计，不能用来判断实际通行条件。

[南校园边界与北门广场](data/south-context.json) 通过 [Overpass API](https://overpass-api.de/) 读取 [校园范围](https://www.openstreetmap.org/way/300917756) 和 [北门广场](https://www.openstreetmap.org/way/301035491)，数据时间为 2026-12-26。坐标使用相同局部投影，保留到 0.1 米。上述轮廓以及游戏「制作与来源」和路线图导出的衍生地图数据同样按 ODbL 1.0 提供。

## 航拍与校图

南校园布局参照[学校公布的校图](https://www.sysu.edu.cn/xxg/zdxq.htm)及飞翔xmfly 的《航拍985校园·中山大学》。原片只用于观察地名、朝向、树冠和楼群轮廓，未分发原片、校图图片或视频音轨。楼号与地物名称的交叉核对见[航拍校对记录](docs/aerial.md)。

## 建筑资料

- [中山大学校园地图册 · 广州校区南校园篇](https://cse.sysu.edu.cn/node/1343)
- [中山大学数字报 · 逸仙路](https://xiaobao.sysu.edu.cn/index.aspx?conid=4774)

仅作为地标与校园环境的参考，未打包校方照片或地图图像。

## 场景材质

下列通用材质、植物叶片和天空由 [Poly Haven](https://polyhaven.com/) 按 [CC0 1.0](https://polyhaven.com/license) 公开。游戏使用其中的颜色、法线和遮罩贴图，以及经过色调映射的天空全景。素材经过降采样或 WebP 压缩，随 [data/textures](data/textures) 一同提供。游戏内的楼体、园林布局、树形、标牌、路面接缝和水面由本项目生成。天空和材质均用于表现质感，拍摄地与校园无关。

| 作者 | 素材 |
| --- | --- |
| Rob Tuytel | [Asphalt 02](https://polyhaven.com/a/asphalt_02)、[Bark Brown 02](https://polyhaven.com/a/bark_brown_02)、[Red Bricks 04](https://polyhaven.com/a/red_bricks_04) |
| Rob Tuytel、Matterfield | [Concrete Floor 03](https://polyhaven.com/a/concrete_floor_03) |
| Charlotte Baglioni | [Concrete Pavement 02](https://polyhaven.com/a/concrete_pavement_02)、[Granite Tile 03](https://polyhaven.com/a/granite_tile_03)、[Grass Ground](https://polyhaven.com/a/grass_ground)、[Leafy Grass](https://polyhaven.com/a/leafy_grass) |
| Dimitrios Savva | [Wood Floor Deck](https://polyhaven.com/a/wood_floor_deck) |
| Rob Tuytel、Rico Cilliers | [Fern 02](https://polyhaven.com/a/fern_02)、[Island Tree 02](https://polyhaven.com/a/island_tree_02)、[Jacaranda Tree](https://polyhaven.com/a/jacaranda_tree) |
| Rico Cilliers | [Grass Bermuda 01](https://polyhaven.com/a/grass_bermuda_01) |
| Greg Zaal、Jarod Guest | [Kloofendal 38d Partly Cloudy (Pure Sky)](https://polyhaven.com/a/kloofendal_38d_partly_cloudy_puresky) |

## 技术

[Three.js](https://threejs.org/) 采用 MIT 许可，见 [THREE-LICENSE.txt](THREE-LICENSE.txt)。构建工具为 esbuild，浏览器验收使用 Playwright Core。


## 地标造型参考

- 中山大学文献与文化遗产管理部的[怀士堂建筑介绍](https://wgb.sysu.edu.cn/article/194)和[马丁堂、惺亭介绍](https://wgb.sysu.edu.cn/article/203)。
- [南校园建筑照片](https://news.ifeng.com/c/8eSFifK7Elr)用于确认怀士堂入口、双塔山墙和窗格比例。
- 仓库展示图和预览片段均为本游戏运行画面。预览由测试驾驶输入生成，剪辑了不同赛道和不同圈次的片段。

## v0.2.0 康乐园环境更新

[14 个点位的校对记录](docs/campus.md) 列出了当时所用的航拍、校报、建筑资料及现场照片。它们只用于核对轮廓与场景关系。v0.2.0 的校训草坪圆形标志、建筑题字、植物和材质均为程序绘制，属于游戏中的简化表现。
