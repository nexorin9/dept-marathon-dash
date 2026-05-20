/**
 * 马拉松赛道渲染器
 * 使用 HTML5 Canvas 绘制赛道和各科室跑者
 */

import { TrackPosition } from '../data/types';
import { TrackConfig, RunnerConfig, RenderOptions } from './types';

export class TrackRenderer {
  private canvas: HTMLCanvasElement;
  private ctx: CanvasRenderingContext2D;
  private trackConfig: TrackConfig;
  private runnerConfig: RunnerConfig;

  constructor(canvas: HTMLCanvasElement) {
    this.canvas = canvas;
    const ctx = canvas.getContext('2d');
    if (!ctx) {
      throw new Error('Failed to get 2D context');
    }
    this.ctx = ctx;

    this.trackConfig = this.defaultTrackConfig();
    this.runnerConfig = this.defaultRunnerConfig();
  }

  /**
   * 默认赛道配置
   */
  public defaultTrackConfig(): TrackConfig {
    return {
      width: 1200,
      height: 600,
      trackColor: '#1a1a2e',
      backgroundColor: '#0f0f1a',
      laneCount: 8,
      laneWidth: 50,
      startLineColor: '#ffffff',
      finishLineColor: '#ffd700',
      mileMarkerColor: '#666666'
    };
  }

  /**
   * 默认跑者配置
   */
  public defaultRunnerConfig(): RunnerConfig {
    return {
      size: 30,
      primaryColor: '#00ff88',
      glowColor: 'rgba(0, 255, 136, 0.5)'
    };
  }

  /**
   * 配置赛道参数
   */
  public setTrackConfig(config: Partial<TrackConfig>): void {
    this.trackConfig = { ...this.trackConfig, ...config };
  }

  /**
   * 配置跑者参数
   */
  public setRunnerConfig(config: Partial<RunnerConfig>): void {
    this.runnerConfig = { ...this.runnerConfig, ...config };
  }

  /**
   * 清除画布
   */
  public clearCanvas(): void {
    this.ctx.fillStyle = this.trackConfig.backgroundColor;
    this.ctx.fillRect(0, 0, this.canvas.width, this.canvas.height);
  }

  /**
   * 绘制跑道
   */
  public drawTrack(positions: TrackPosition[]): void {
    this.clearCanvas();

    const centerY = this.canvas.height / 2;
    const trackLength = this.canvas.width - 100;
    const laneHeight = this.canvas.height / (this.trackConfig.laneCount + 1);

    // 绘制跑道背景（赛道条）
    this.drawTrackBackground(trackLength, centerY, laneHeight);

    // 绘制起跑线
    this.drawStartLine(50, centerY - (this.trackConfig.laneCount * laneHeight) / 2);

    // 绘制终点线
    this.drawFinishLine(50 + trackLength, centerY - (this.trackConfig.laneCount * laneHeight) / 2);

    // 绘制里程标记
    this.drawMileMarkers(50, trackLength, centerY - (this.trackConfig.laneCount * laneHeight) / 2);

    // 绘制各科室跑者
    positions.forEach((pos, index) => {
      const laneIndex = index % this.trackConfig.laneCount;
      const x = 50 + pos.distance * trackLength;
      const y = centerY - ((this.trackConfig.laneCount * laneHeight) / 2) + (laneIndex + 0.5) * laneHeight;

      // 获取科室颜色
      const color = this.getDeptColor(pos.deptName);
      this.drawRunnerIcon(x, y, pos.deptName, color, pos.distance);
    });

    // 绘制图例
    this.drawLegend(positions, centerY + (this.trackConfig.laneCount * laneHeight) / 2 + 30);
  }

  /**
   * 绘制跑道背景
   */
  private drawTrackBackground(length: number, centerY: number, laneHeight: number): void {
    const trackHeight = this.trackConfig.laneCount * laneHeight;
    const startX = 50;

    // 绘制跑道外框
    this.ctx.strokeStyle = '#333355';
    this.ctx.lineWidth = 2;
    this.ctx.strokeRect(startX, centerY - trackHeight / 2, length, trackHeight);

    // 绘制跑道分隔线
    this.ctx.strokeStyle = '#222244';
    this.ctx.lineWidth = 1;
    for (let i = 1; i < this.trackConfig.laneCount; i++) {
      const y = centerY - trackHeight / 2 + i * laneHeight;
      this.ctx.beginPath();
      this.ctx.moveTo(startX, y);
      this.ctx.lineTo(startX + length, y);
      this.ctx.stroke();
    }
  }

  /**
   * 绘制起跑线
   */
  private drawStartLine(x: number, startY: number): void {
    const trackHeight = this.trackConfig.laneCount * (this.canvas.height / (this.trackConfig.laneCount + 1));

    this.ctx.strokeStyle = this.trackConfig.startLineColor;
    this.ctx.lineWidth = 3;
    this.ctx.beginPath();
    this.ctx.moveTo(x, startY);
    this.ctx.lineTo(x, startY + trackHeight);
    this.ctx.stroke();

    // 起跑线文字
    this.ctx.fillStyle = '#ffffff';
    this.ctx.font = 'bold 14px Arial';
    this.ctx.fillText('起点', x - 25, startY + trackHeight / 2);
  }

  /**
   * 绘制终点线
   */
  private drawFinishLine(x: number, startY: number): void {
    const trackHeight = this.trackConfig.laneCount * (this.canvas.height / (this.trackConfig.laneCount + 1));

    // 黑白格子终点线
    const checkerSize = 15;
    const rows = Math.floor(trackHeight / checkerSize);

    for (let row = 0; row < rows; row++) {
      for (let col = 0; col < 2; col++) {
        this.ctx.fillStyle = (row + col) % 2 === 0 ? '#ffffff' : '#000000';
        this.ctx.fillRect(
          x - checkerSize + col * checkerSize,
          startY + row * checkerSize,
          checkerSize,
          checkerSize
        );
      }
    }

    // 终点文字
    this.ctx.fillStyle = '#ffd700';
    this.ctx.font = 'bold 14px Arial';
    this.ctx.fillText('终点', x + 5, startY + trackHeight / 2);
  }

  /**
   * 绘制里程标记
   */
  private drawMileMarkers(startX: number, length: number, startY: number): void {
    const trackHeight = this.trackConfig.laneCount * (this.canvas.height / (this.trackConfig.laneCount + 1));
    const markers = [0.25, 0.5, 0.75];

    this.ctx.strokeStyle = this.trackConfig.mileMarkerColor;
    this.ctx.lineWidth = 1;
    this.ctx.setLineDash([5, 5]);

    markers.forEach(mile => {
      const x = startX + mile * length;

      // 垂直标记线
      this.ctx.beginPath();
      this.ctx.moveTo(x, startY);
      this.ctx.lineTo(x, startY + trackHeight);
      this.ctx.stroke();

      // 里程标签
      this.ctx.fillStyle = this.trackConfig.mileMarkerColor;
      this.ctx.font = '12px Arial';
      this.ctx.fillText(`${mile * 100}%`, x - 10, startY - 5);
    });

    this.ctx.setLineDash([]);
  }

  /**
   * 绘制跑者图标
   */
  private drawRunnerIcon(
    x: number,
    y: number,
    deptName: string,
    color: string,
    distance: number
  ): void {
    const size = this.runnerConfig.size;

    // 绘制光晕
    const gradient = this.ctx.createRadialGradient(x, y, 0, x, y, size * 1.5);
    gradient.addColorStop(0, color);
    gradient.addColorStop(1, 'transparent');
    this.ctx.fillStyle = gradient;
    this.ctx.beginPath();
    this.ctx.arc(x, y, size * 1.5, 0, Math.PI * 2);
    this.ctx.fill();

    // 绘制圆形跑者
    this.ctx.fillStyle = color;
    this.ctx.beginPath();
    this.ctx.arc(x, y, size / 2, 0, Math.PI * 2);
    this.ctx.fill();

    // 绘制边框
    this.ctx.strokeStyle = '#ffffff';
    this.ctx.lineWidth = 2;
    this.ctx.stroke();

    // 绘制部门名称
    this.ctx.fillStyle = '#ffffff';
    this.ctx.font = '10px Arial';
    this.ctx.textAlign = 'center';
    this.ctx.fillText(deptName, x, y + size + 12);

    // 绘制距离百分比
    this.ctx.fillStyle = color;
    this.ctx.font = 'bold 10px Arial';
    this.ctx.fillText(`${(distance * 100).toFixed(1)}%`, x, y - size / 2 - 5);

    this.ctx.textAlign = 'left';
  }

  /**
   * 获取科室对应颜色
   */
  private getDeptColor(deptName: string): string {
    const colors = [
      '#FF6B6B', // 红
      '#4ECDC4', // 青
      '#45B7D1', // 蓝
      '#96CEB4', // 绿
      '#FFEAA7', // 黄
      '#DDA0DD', // 紫
      '#98D8C8', // 浅绿
      '#F7DC6F'  // 金黄
    ];

    // 根据科室名称生成一致的颜色
    let hash = 0;
    for (let i = 0; i < deptName.length; i++) {
      hash = deptName.charCodeAt(i) + ((hash << 5) - hash);
    }

    return colors[Math.abs(hash) % colors.length];
  }

  /**
   * 绘制图例
   */
  private drawLegend(positions: TrackPosition[], startY: number): void {
    this.ctx.fillStyle = '#ffffff';
    this.ctx.font = '12px Arial';
    this.ctx.fillText('图例:', 50, startY);

    const legendX = 100;
    const boxSize = 15;
    let currentX = legendX;

    positions.slice(0, 8).forEach((pos, index) => {
      const color = this.getDeptColor(pos.deptName);

      // 颜色方块
      this.ctx.fillStyle = color;
      this.ctx.fillRect(currentX, startY - 12, boxSize, boxSize);

      // 科室名称
      this.ctx.fillStyle = '#ffffff';
      this.ctx.font = '10px Arial';
      this.ctx.fillText(`${pos.deptName} (${(pos.distance * 100).toFixed(1)}%)`, currentX + boxSize + 5, startY);

      currentX += 100;
    });
  }

  /**
   * 渲染到指定尺寸
   */
  public renderToSize(
    positions: TrackPosition[],
    width: number,
    height: number,
    options?: RenderOptions
  ): void {
    this.canvas.width = width;
    this.canvas.height = height;
    this.trackConfig.width = width;
    this.trackConfig.height = height;

    const showLabels = options?.showLabels ?? true;
    const showMileMarkers = options?.showMileMarkers ?? true;

    this.drawTrack(positions);
  }

  /**
   * 导出为图片数据
   */
  public toDataURL(type: string = 'image/png', quality?: number): string {
    return this.canvas.toDataURL(type, quality);
  }
}

/**
 * 创建渲染器实例
 */
export function createTrackRenderer(canvas: HTMLCanvasElement): TrackRenderer {
  return new TrackRenderer(canvas);
}