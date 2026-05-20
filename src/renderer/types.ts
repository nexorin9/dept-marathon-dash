/**
 * 渲染器模块数据类型定义
 */

export interface TrackConfig {
  width: number;
  height: number;
  trackColor: string;
  backgroundColor: string;
  laneCount: number;
  laneWidth: number;
  startLineColor: string;
  finishLineColor: string;
  mileMarkerColor: string;
}

export interface RunnerConfig {
  size: number;
  primaryColor: string;
  glowColor: string;
}

export interface RenderOptions {
  showLabels?: boolean;
  showMileMarkers?: boolean;
  showRankings?: boolean;
  animationProgress?: number; // 0-1 for animation
}