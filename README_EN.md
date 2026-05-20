# Department Performance Marathon Dashboard

Map department performance indicators (drug ratio / CMI / average hospital stay / surgery volume, etc.) to marathon track distances, with departments advancing along the track, rendered dynamically via Canvas. Department heads and hospital executives can "watch" departments compete on the meeting room big screen.

## Project Background

Hospital performance management typically stays at the spreadsheet and report level, lacking intuitive, perceivable visualizations. This project transforms performance data into a "marathon," allowing decision-makers to instantly see the "race" status of each department.

## Core Features

- **Track Visualization**: Map performance indicators to track distances, departments advance along the track
- **Dynamic Animation**: Real-time display of running postures for each department, differentiated speed visualization
- **Big Screen Adaptation**: Designed for meeting room displays (1920x1080)
- **CLI Tool**: Supports report generation, PNG export, batch processing
- **Web API**: Provides data interfaces, supports big screen polling

## Quick Start

### Installation

```bash
npm install
```

### Generate Track Report

```bash
node bin/cli.js generate --input data/sample/dept_performance.json --output report.html
```

### Preview Mode

```bash
node bin/cli.js preview --port 3000
```

### Department Ranking

```bash
node bin/cli.js rank --metric drug_ratio --asc
```

## Project Structure

```
dept-marathon-dash/
├── bin/
│   └── cli.js           # CLI entry point
├── src/
│   ├── api/             # API server
│   ├── config/          # Configuration system
│   ├── data/            # Data adapter layer
│   ├── engine/          # Mapping engine
│   ├── renderer/        # Renderer
│   └── utils/           # Utilities
├── templates/
│   └── marathon.html    # Big screen display template
├── data/
│   └── sample/          # Sample data
└── config/
    └── *.yaml.example   # Configuration examples
```

## CLI Commands

| Command | Description |
|---------|-------------|
| `generate` | Generate static HTML report |
| `preview` | Start preview server |
| `rank` | Output department ranking by metric |
| `export` | Export PNG image |
| `batch` | Batch generate monthly reports |
| `compare` | Compare two departments' performance |

## Configuration

### Metric Weights (weights.yaml)

```yaml
drug_ratio: 0.3      # Drug ratio weight
cmi: 0.25            # CMI value weight
avg_stay_days: 0.25  # Average hospital stay weight
surgery_count: 0.2   # Surgery volume weight
```

### Track Layout (layout.yaml)

```yaml
laps: 3                      # Number of laps
distance_per_lap: 1000       # Distance per lap (meters)
track_color: "#2c3e50"       # Track color
background_color: "#ecf0f1" # Background color
```

## Tech Stack

- Node.js / TypeScript
- HTML5 Canvas (track rendering)
- Express (API server)
- Commander (CLI tool)

## License

MIT License

---

## Support the Author

If you find this project helpful, feel free to buy me a coffee! ☕

![Buy Me a Coffee](buymeacoffee.png)

**Buy me a coffee (crypto)**

| Chain | Address |
|-------|---------|
| BTC | `bc1qc0f5tv577z7yt59tw8sqaq3tey98xehy32frzd` |
| ETH / USDT | `0x3b7b6c47491e4778157f0756102f134d05070704` |
| SOL | `6Xuk373zc6x6XWcAAuqvbWW92zabJdCmN3CSwpsVM6sd` |
