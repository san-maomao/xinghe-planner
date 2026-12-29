# 验证记录与手工复测

记录于 2026-12-30 北京时间，JSON 时间为 UTC。环境为 Windows、Python 3.12.10、Chromium 160（ego lite 的页面环境，浏览器报告 Chrome/160.0.0.0）。手机为 390 × 844 CSS 像素的窄屏模拟，未宣称做过实体手机或其他浏览器认证。Node.js v24.21.0 仅用于附加的离线算法测试。

## 证据如何产生

把题包基线解压到独立空目录，只从解压副本的 `reference/` 启动静态服务。对两种视口和附加交互分别执行一轮浏览器测试。采集完成后把截图、测量、报告和清单放回发布包。验收后的运行目录与本包运行目录已逐文件比对。服务器只监听回环地址，记录结束后由测试程序停止。日志包含本机回环地址，不含外部访问者。

| 验证 | 根目录命令或动作 | 原始记录 |
|---|---|---|
| 数据与口径 | `python verify_data.py` | [data.txt](data.txt) |
| 启动与资源 | `python -m http.server 8080 --directory reference --bind 127.0.0.1` | [http.txt](http.txt)，三轮共 137 个 HTTP 200 |
| 网页算法与独立算例 | 可选 `node evidence/verify_model.mjs` | [model.txt](model.txt) |
| 截图尺寸与存档、DOM、CSV 数字复查 | `python evidence/check_evidence.py` | [checked.txt](checked.txt) |
| 颜色抽检 | `python evidence/contrast.py` | [contrast.txt](contrast.txt) |
| 发布文件完整性 | `python verify_package.py` | 现场逐文件读入，输出结果以本地副本为准 |

以上文本以 $ 开头的行为命令，[exit 0] 为进程退出值，其间保留标准输出。静态服务日志单独保存真实 GET 行。浏览器计数按页面会话范围记录。数据、截图和记录复查脚本不代替重新运行浏览器。

## 图像索引

| 动作结束时 | 1440 × 900 | 390 × 844 |
|---|---|---|
| 初始 | [首屏](desktop-initial.png) | [首屏](mobile-initial.png) |
| 选 9 月累计结余，餐饮改为 3,100 | [改后](desktop-changed.png) | [改后](mobile-changed.png) |
| 刷新 | [刷新](desktop-reload.png) | [刷新](mobile-reload.png) |
| 查看月度明细 | [表格](desktop-detail.png) | [卡片](mobile-detail.png) |
| 确认重置 | [重置](desktop-reset.png) | [重置](mobile-reset.png) |
| 再刷新后滚动范围 | [长图](desktop-full.png) | [长图](mobile-full.png) |

另见[停止服务后在已载入页面操作三项滑杆与悬停的记录](sliders.json)，以及[全预算上限的缺口画面](deficit.png)。截图是浏览器原始输出，未合成数值。各轮测量见 [desktop.json](desktop.json)、[mobile.json](mobile.json)、[interactions.json](interactions.json)。`boxes` 数组顺序为左边距、上边距、宽、高，单位均为 CSS 像素。`viewport` 中 client 是文档可用宽度，scroll 是内容宽度，wide、bounds 为溢出项，pairs 检查目标插画和文字框是否交叠。桌面有 15 像素滚动条，故 1440 对应 1425 的文档宽度。未发现横向溢出。

## 独立操作步骤

1. 在独立浏览器配置中从根目录启动本地服务。打开 `http://127.0.0.1:8080/`。浏览器缩放 100%，开发者工具置于独立窗口或使用响应模式，设备缩放系数 1。打开控制台和网络记录，禁用缓存，逐一检查 DOM、资源与图像。首屏默认 1 月。需要自动读数时可审阅 [observer.js](observer.js) 的只读采样函数。
2. 选累计结余、9 月。令餐饮滑杆获得焦点，向右一次到 2,700。再用数字框改为 3,100 并按回车。返回页面顶部截图。刷新后复核数据和曲线。打开月度明细，按 Esc 返回。依次选择宽松、精简、均衡，观察先前修改保留。
3. 点重置再取消，确认仍为 59,520 元。再次点重置并确认，刷新，初始值恢复。重复两种视口。在网页已经载入后，仅对本页模拟离线，切精简、选 12 月、把购物改为 800，全年结余 79,920 元且没有外部请求。恢复网络条件、重置。该项验证已载入页面的离线交互；首次访问仍需要本机静态服务。
4. 核对 320 至 1440 之间的 22 个离散宽度，列表在 interactions.json 的 widths。用 Tab 顺序访问 29 个焦点位置，再用方向键、Home、End 切月份，查看各目标 12 行明细。打开分配规则。测试文字、空白、2749、2750、Esc 取消和三组预算上下限。换情景并只恢复一份预设。
5. 恢复初始设置，导出 [CSV 样本](sample.csv)。校验每月、每列与独立计算一致。存档损坏用本应用测试键写入无效 JSON 模拟。写入失败用测试页短暂模拟存储配额异常，随即恢复。重置对照使用一个独立、临时的同源哨兵键，核对后只移除测试哨兵。勿在含真实数据的浏览器环境做故障注入。
6. 对比度按 [W3C 的文字对比度说明](https://www.w3.org/WAI/WCAG22/Understanding/contrast-minimum.html)计算 sRGB 相对亮度比。21 组固定颜色含文字、折线、进度条与焦点。这是抽样核验，未声称已覆盖所有像素或完整无障碍认证。

## 迭代记录

初次窄屏测试发现，带“月”后缀的 12 个按钮在小屏过密，320 像素时导航和右侧按钮挤占宽度。已将窄屏月份改为单数字标识并保留无障碍月份名，调整了顶部布局。又修正对比卡片中“选择”两个字的折行，打开明细时优先定位所选月份。此目录保留修改后的复测结果。
