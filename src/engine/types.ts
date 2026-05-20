/**
 * 引擎模块数据类型定义
 */

export interface MetricRange {
  min: number;
  max: number;
}

export interface NormalizedMetric {
  name: string;
  originalValue: number;
  normalizedValue: number; // 0-1 归一化值
  direction: 'higher-better' | 'lower-better';
}

export interface ScoreBreakdown {
  metric: string;
  rawValue: number;
  normalizedValue: number;
  weightedValue: number;
  direction: 'higher-better' | 'lower-better';
}

export interface AnimationFrame {
  timestamp: number;
  positions: Map<string, number>; // deptName -> position 0-1
}
