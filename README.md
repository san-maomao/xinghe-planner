# 星禾家庭财务规划室

**xinghe-planner** · 可交互的家庭年度预算与储蓄目标看板

把每月餐饮预算从 2,600 元调到 3,100 元，全年结余会少 6,000 元。更容易被忽略的是，教育金达标的时间也从今年 12 月变成了明年 1 月。这个看板让学员自己动手算清两者的关系。

[看桌面长图](evidence/desktop-full.png) · [看手机长图](evidence/mobile-full.png) · [原始委托](task/01-brief.md) · [逐项验收](rubric/checklist.csv) · [来源与授权](RIGHTS.md)

![星禾年度目标看板，均衡情景下的初始画面](evidence/desktop-initial.png)

## 启动

建议使用仓库的 Download ZIP，或执行 git -c core.autocrlf=false clone 并指定仓库地址，以免自动转换换行符影响逐字节校验。解压或克隆后，进入包含本文件的目录。以下命令只用 Python 3.9+ 标准库，无需安装依赖或连接外网。

```sh
python verify_data.py
python -m http.server 8080 --directory reference --bind 127.0.0.1
```

浏览器打开 `http://127.0.0.1:8080/`。macOS 或 Linux 中若解释器名为 `python3`，替换上述命令开头的 `python`。关闭服务用 Ctrl+C。不要直接双击 HTML，浏览器会限制本地模块与 CSV 请求。

## 90 秒体验

1. 初始均衡情景。选 9 月，看见 550 元缺口。点月度明细，10 月可用额先补缺，再计 14.03 元模拟费。
2. 把日常餐饮改为 3,100 元，按回车。全年结余应为 59,520 元。查看教育金详情，年末余额为 55,496.87 元，第 13 月达标。
3. 切换到精简再回到均衡，查看刚才的修改。刷新页面，再核对月份、预算和图表。
4. 导出当前情景明细。点“重置”，先取消检查保留，再确认检查恢复。所有金额都是合成的教学样例。

## 题包怎么使用

| 给谁 | 从这里开始 |
|---|---|
| 做题者 | [原始委托与两轮变更](task/01-brief.md)、[界面规格](task/02-spec.md)、[计算合同](task/03-money.md) 和 [输入目录](inputs/) |
| 参考实现维护者 | [启动、数据与模块分工](reference/README.md)、[完整网页](reference/) |
| 评审者 | [判定办法](rubric/README.md)、[逐项清单](rubric/checklist.csv)、[固定算例](rubric/expected.json)、[实测记录](evidence/README.md) |
| 数据管理者 | [文件清单](SOURCES.csv)、[使用权](RIGHTS.md)、[查重边界](uniqueness/README.md)、[完整性校验](SHA256SUMS) |

作为盲测题使用时，只分发 `task/` 与 `inputs/` 以及适用的权利说明。其余目录含参考答案和测试结果。

这是金融理财领域的一道中等难度网站开发任务。项目背景为模拟委托，代码、数据、插画与测试为本题专门制作。不连接金融账户，不接受资金，不构成投资建议。
