#!/usr/bin/env node

/**
 * 科室绩效马拉松 - CLI工具
 * 支持：生成静态HTML报告、预览模式、指定数据文件、导出PNG图片
 */

const { program } = require('commander');
const path = require('path');
const fs = require('fs');

// Import our modules
const { DataAdapter } = require('../dist/data/DataAdapter');
const { MetricsMapper } = require('../dist/engine/MetricsMapper');

/**
 * 生成静态HTML报告
 */
async function generateReport(inputFile, outputFile, options = {}) {
  console.log(`📊 正在生成报告: ${inputFile} -> ${outputFile}`);

  // Load data
  const adapter = new DataAdapter();
  const metrics = adapter.loadPerformanceData(inputFile);
  console.log(`   已加载 ${metrics.length} 个科室的数据`);

  // Map to track positions
  const mapper = new MetricsMapper(options.weights);
  const allMetrics = adapter.getAllMetrics();
  const positions = mapper.getTrackPositions(allMetrics);
  console.log(`   已计算 ${positions.length} 个科室的赛道位置`);

  // Generate HTML report
  const templatePath = options.template || path.join(__dirname, '../templates/marathon.html');

  if (!fs.existsSync(templatePath)) {
    throw new Error(`模板文件不存在: ${templatePath}`);
  }

  let html = fs.readFileSync(templatePath, 'utf-8');

  // Inject data into template
  const dataScript = `<script>
    window.__INITIAL_DATA__ = ${JSON.stringify({ month: adapter.getMonth(), positions })};
  </script>`;

  // Replace or inject data
  if (html.includes('window.__INITIAL_DATA__')) {
    html = html.replace(/window\.__INITIAL_DATA__\s*=\s*[^;]+;/, dataScript);
  } else {
    html = html.replace('<head>', `<head>${dataScript}`);
  }

  // Write output
  fs.mkdirSync(path.dirname(outputFile), { recursive: true });
  fs.writeFileSync(outputFile, html, 'utf-8');
  console.log(`✅ 报告已生成: ${outputFile}`);
}

/**
 * 预览模式 - 启动本地HTTP服务器
 */
function previewMode(port = 8080, dataFile = null) {
  const http = require('http');
  const url = require('url');

  console.log(`🚀 启动预览服务器: http://localhost:${port}`);
  console.log(`   数据文件: ${dataFile || '使用默认示例数据'}`);

  const templatePath = path.join(__dirname, '../templates/marathon.html');
  let htmlTemplate = fs.readFileSync(templatePath, 'utf-8');

  // Load data if provided
  let initialData = { month: '2024-01', positions: [] };
  if (dataFile && fs.existsSync(dataFile)) {
    try {
      const adapter = new DataAdapter();
      const metrics = adapter.loadPerformanceData(dataFile);
      const mapper = new MetricsMapper();
      const allMetrics = adapter.getAllMetrics();
      const positions = mapper.getTrackPositions(allMetrics);
      initialData = { month: adapter.getMonth(), positions };
    } catch (e) {
      console.warn(`   警告: 无法加载数据文件: ${e.message}`);
    }
  }

  const dataScript = `<script>window.__INITIAL_DATA__ = ${JSON.stringify(initialData)};</script>`;
  htmlTemplate = htmlTemplate.replace('<head>', `<head>${dataScript}`);

  const server = http.createServer((req, res) => {
    const parsedUrl = url.parse(req.url, true);

    if (parsedUrl.pathname === '/data') {
      // API endpoint for data refresh
      res.writeHead(200, { 'Content-Type': 'application/json', 'Access-Control-Allow-Origin': '*' });
      res.end(JSON.stringify(initialData));
    } else {
      res.writeHead(200, { 'Content-Type': 'text/html; charset=utf-8' });
      res.end(htmlTemplate);
    }
  });

  server.listen(port, () => {
    console.log(`\n✨ 预览服务器已启动`);
    console.log(`   打开浏览器访问: http://localhost:${port}`);
    console.log(`   按 Ctrl+C 停止服务器\n`);
  });

  process.on('SIGINT', () => {
    console.log('\n\n🛑 正在停止服务器...');
    server.close();
    process.exit(0);
  });
}

/**
 * 导出PNG图片
 */
async function exportToPng(inputFile, outputFile, options = {}) {
  console.log(`🖼️  正在导出PNG: ${inputFile} -> ${outputFile}`);

  const Jimp = require('jimp');
  const { Canvas } = require('canvas');

  // Load data
  const adapter = new DataAdapter();
  const metrics = adapter.loadPerformanceData(inputFile);
  const mapper = new MetricsMapper();
  const allMetrics = adapter.getAllMetrics();
  const positions = mapper.getTrackPositions(allMetrics);

  // Create canvas
  const width = options.width || 1600;
  const height = options.height || 600;
  const canvas = new Canvas(width, height);
  const ctx = canvas.getContext('2d');

  // Draw background
  ctx.fillStyle = '#1a1a2e';
  ctx.fillRect(0, 0, width, height);

  // Draw track
  const trackY = height / 2;
  const trackHeight = 80;
  const padding = 100;

  ctx.strokeStyle = '#4a4a6a';
  ctx.lineWidth = trackHeight;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(padding, trackY);
  ctx.lineTo(width - padding, trackY);
  ctx.stroke();

  // Draw start line
  ctx.fillStyle = '#00ff88';
  ctx.fillRect(padding - 5, trackY - trackHeight, 10, trackHeight * 2);

  // Draw finish line (checkered)
  const finishX = width - padding;
  const checkerSize = 10;
  for (let row = 0; row < 8; row++) {
    for (let col = 0; col < 2; col++) {
      ctx.fillStyle = (row + col) % 2 === 0 ? '#ffffff' : '#000000';
      ctx.fillRect(finishX + col * checkerSize, trackY - trackHeight + row * checkerSize, checkerSize, checkerSize);
    }
  }

  // Draw runners
  const colors = ['#ff6b6b', '#4ecdc4', '#45b7d1', '#96ceb4', '#ffeaa7', '#dfe6e9', '#a29bfe', '#fd79a8'];
  positions.forEach((pos, i) => {
    const x = padding + pos.distance * (width - padding * 2);
    const y = trackY - trackHeight / 2 + (i % 3) * 30 - 30;

    ctx.fillStyle = colors[i % colors.length];
    ctx.beginPath();
    ctx.arc(x, y, 15, 0, Math.PI * 2);
    ctx.fill();

    // Label
    ctx.fillStyle = '#ffffff';
    ctx.font = '12px sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(pos.deptName.substring(0, 4), x, y + 25);
  });

  // Save to file
  const buffer = canvas.toBuffer('image/png');
  fs.writeFileSync(outputFile, buffer);
  console.log(`✅ PNG已导出: ${outputFile}`);
}

/**
 * 打印帮助信息
 */
function printExamples() {
  console.log(`
📖 使用示例:

  生成报告:
    $ marathon generate --input data/sample/dept_performance.json --output report.html

  预览模式:
    $ marathon preview --port 3000 --data data/sample/dept_performance.json

  导出PNG:
    $ marathon export --input data/sample/dept_performance.json --output track.png --width 1920 --height 600

  查看排名:
    $ marathon rank --metric cmi --order desc

  批量生成月度报告:
    $ marathon batch --input-dir data/monthly --output-dir reports/

  科室对比:
    $ marathon compare --dept1 内科 --dept2 外科 --input data/sample/dept_performance.json
`);
}

// Main command
program
  .name('marathon')
  .description('科室绩效马拉松赛道可视化CLI工具')
  .version('1.0.0');

// generate 命令
program
  .command('generate')
  .description('生成静态HTML报告')
  .option('-i, --input <file>', '输入数据文件 (JSON)', 'data/sample/dept_performance.json')
  .option('-o, --output <file>', '输出HTML文件', 'output/report.html')
  .option('-t, --template <file>', 'HTML模板路径')
  .action(async (options) => {
    try {
      await generateReport(options.input, options.output, { template: options.template });
    } catch (error) {
      console.error('❌ 生成报告失败:', error.message);
      process.exit(1);
    }
  });

// preview 命令
program
  .command('preview')
  .description('启动本地HTTP服务器预览')
  .option('-p, --port <number>', '端口号', '8080')
  .option('-d, --data <file>', '数据文件路径')
  .action((options) => {
    previewMode(parseInt(options.port), options.data);
  });

// export 命令
program
  .command('export')
  .description('导出PNG图片')
  .option('-i, --input <file>', '输入数据文件 (JSON)', 'data/sample/dept_performance.json')
  .option('-o, --output <file>', '输出PNG文件', 'output/track.png')
  .option('--width <number>', '图片宽度', '1600')
  .option('--height <number>', '图片高度', '600')
  .action(async (options) => {
    try {
      await exportToPng(options.input, options.output, {
        width: parseInt(options.width),
        height: parseInt(options.height)
      });
    } catch (error) {
      console.error('❌ 导出PNG失败:', error.message);
      process.exit(1);
    }
  });

// rank 命令
program
  .command('rank')
  .description('按指标输出科室排名')
  .option('-m, --metric <name>', '指标名称 (drugRatio/cmi/avgStayDays/surgeryCount/outpatientCount/inpatientCount)', 'cmi')
  .option('-o, --order <order>', '排序方式 (asc/desc)', 'desc')
  .option('-i, --input <file>', '输入数据文件', 'data/sample/dept_performance.json')
  .action((options) => {
    const adapter = new DataAdapter();
    const metrics = adapter.loadPerformanceData(options.input);

    const metricKey = options.metric;
    const ascending = options.order === 'asc';

    const sorted = [...metrics].sort((a, b) => {
      const aVal = a[metricKey];
      const bVal = b[metricKey];
      return ascending ? aVal - bVal : bVal - aVal;
    });

    console.log(`\n📊 科室排名 (按 ${metricKey} ${options.order === 'asc' ? '升序' : '降序'}):`);
    console.log('─'.repeat(50));
    sorted.forEach((dept, i) => {
      const medal = i === 0 ? '🥇' : i === 1 ? '🥈' : i === 2 ? '🥉' : '  ';
      const value = dept[metricKey];
      console.log(`${medal} ${i + 1}. ${dept.deptName.padEnd(10)} ${value.toFixed(2)}`);
    });
    console.log('');
  });

// compare 命令
program
  .command('compare')
  .description('对比两个科室的绩效指标')
  .option('--dept1 <name>', '第一个科室名称')
  .option('--dept2 <name>', '第二个科室名称')
  .option('-i, --input <file>', '输入数据文件', 'data/sample/dept_performance.json')
  .action((options) => {
    if (!options.dept1 || !options.dept2) {
      console.error('❌ 需要指定 --dept1 和 --dept2');
      process.exit(1);
    }

    const adapter = new DataAdapter();
    adapter.loadPerformanceData(options.input);

    const d1 = adapter.getMetrics(options.dept1);
    const d2 = adapter.getMetrics(options.dept2);

    if (!d1 || !d2) {
      console.error('❌ 未找到指定的科室');
      process.exit(1);
    }

    console.log(`\n📊 科室对比: ${d1.deptName} vs ${d2.deptName}`);
    console.log('─'.repeat(60));

    const metrics = ['drugRatio', 'cmi', 'avgStayDays', 'surgeryCount', 'outpatientCount', 'inpatientCount'];
    const labels = { drugRatio: '药占比', cmi: 'CMI', avgStayDays: '平均住院日', surgeryCount: '手术量', outpatientCount: '门诊量', inpatientCount: '住院量' };

    metrics.forEach(m => {
      const v1 = d1[m];
      const v2 = d2[m];
      const diff = v1 - v2;
      const pct = ((diff / v2) * 100).toFixed(1);
      const better = diff > 0 ? '↑' : diff < 0 ? '↓' : '=';
      console.log(`  ${labels[m].padEnd(10)}: ${v1.toFixed(2).padStart(8)} vs ${v2.toFixed(2).padStart(8)}  ${better} ${diff > 0 ? '+' : ''}${diff.toFixed(2)} (${pct}%)`);
    });
    console.log('');
  });

// --examples 参数
program
  .on('--examples', () => {
    printExamples();
    process.exit(0);
  });

// 解析参数
program.parse(process.argv);

// 如果没有提供任何命令，显示帮助
if (!process.argv.slice(2).length) {
  program.outputHelp();
  console.log('\n💡 使用 --examples 查看更多示例');
}