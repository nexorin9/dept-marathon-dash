# 科室绩效马拉松赛道可视化系统

将科室绩效指标（药占比/CMI/平均住院日/手术量等）映射为马拉松赛道长度，各科室沿赛道前进，用 Canvas 输出动态赛道可视化。科主任和院长可在会议室大屏上「观看」各科室绩效赛跑。

## 项目背景

医院绩效管理通常停留在表格和报表层面，缺乏直观、可感知的可视化呈现。本项目将绩效数据转化为一场「马拉松」，让决策者一眼看清各科室的「赛跑」态势。

## 核心功能

- **赛道可视化**：将绩效指标映射为赛道距离，科室沿赛道前进
- **动态动画**：实时展示各科室跑步姿态，速度差异化显示
- **大屏适配**：专为会议室大屏设计（1920x1080）
- **CLI 工具**：支持生成报告、导出PNG、批量处理
- **Web API**：提供数据接口，支持大屏轮询

## 快速开始

### 安装

```bash
npm install
```

### 生成赛道报告

```bash
node bin/cli.js generate --input data/sample/dept_performance.json --output report.html
```

### 预览模式

```bash
node bin/cli.js preview --port 3000
```

### 科室排名

```bash
node bin/cli.js rank --metric drug_ratio --asc
```

## 项目结构

```
dept-marathon-dash/
├── bin/
│   └── cli.js           # CLI 入口
├── src/
│   ├── api/             # API 服务器
│   ├── config/          # 配置系统
│   ├── data/            # 数据适配层
│   ├── engine/          # 映射引擎
│   ├── renderer/        # 渲染器
│   └── utils/           # 工具函数
├── templates/
│   └── marathon.html    # 大屏展示模板
├── data/
│   └── sample/          # 示例数据
└── config/
    └── *.yaml.example   # 配置示例
```

## CLI 命令

| 命令 | 说明 |
|------|------|
| `generate` | 生成静态HTML报告 |
| `preview` | 启动预览服务器 |
| `rank` | 按指标输出科室排名 |
| `export` | 导出PNG图片 |
| `batch` | 批量生成月度报告 |
| `compare` | 对比两个科室绩效 |

## 配置说明

### 指标权重 (weights.yaml)

```yaml
drug_ratio: 0.3      # 药占比权重
cmi: 0.25            # CMI值权重
avg_stay_days: 0.25  # 平均住院日权重
surgery_count: 0.2   # 手术量权重
```

### 赛道布局 (layout.yaml)

```yaml
laps: 3                      # 圈数
distance_per_lap: 1000       # 每圈距离(米)
track_color: "#2c3e50"       # 赛道颜色
background_color: "#ecf0f1" # 背景颜色
```

## 技术栈

- Node.js / TypeScript
- HTML5 Canvas（赛道渲染）
- Express（API 服务器）
- Commander（CLI 工具）

## 许可证

MIT License

---

## 支持作者

如果您觉得这个项目对您有帮助，欢迎打赏支持！
Wechat:gdgdmp
![Buy Me a Coffee](buymeacoffee.png)

**Buy me a coffee (crypto)**

| 币种 | 地址 |
|------|------|
| BTC | `bc1qc0f5tv577z7yt59tw8sqaq3tey98xehy32frzd` |
| ETH / USDT | `0x3b7b6c47491e4778157f0756102f134d05070704` |
| SOL | `6Xuk373zc6x6XWcAAuqvbWW92zabJdCmN3CSwpsVM6sd` |