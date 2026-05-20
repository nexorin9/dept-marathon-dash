/**
 * 绩效指标归一化映射引擎
 * 将多个不同量纲的绩效指标归一化并映射为赛道距离
 */

import { DeptMetrics, MetricWeights, TrackPosition } from '../data/types';
import { NormalizedMetric, ScoreBreakdown } from './types';

export class MetricsMapper {
  private weights: MetricWeights;

  constructor(weights?: MetricWeights) {
    this.weights = weights || this.defaultWeights();
  }

  /**
   * 默认权重配置（均等权重）
   */
  public defaultWeights(): MetricWeights {
    return {
      drugRatio: 1.0,
      cmi: 1.0,
      avgStayDays: 1.0,
      surgeryCount: 1.0,
      outpatientCount: 1.0,
      inpatientCount: 1.0
    };
  }

  /**
   * 将单个指标值归一化到 0-1 范围
   * @param value 当前值
   * @param min 最小值
   * @param max 最大值
   * @param direction 方向：higher-better（越高越好如CMI）或 lower-better（越低越好如药占比）
   */
  public normalizeMetric(value: number, min: number, max: number, direction: 'higher-better' | 'lower-better'): number {
    if (max === min) {
      return 0.5; // 避免除零
    }

    let normalized: number;
    if (direction === 'higher-better') {
      // 越高越好：value越大越接近1
      normalized = (value - min) / (max - min);
    } else {
      // 越低越好：value越小越接近1
      normalized = (max - value) / (max - min);
    }

    // 确保在 0-1 范围内
    return Math.max(0, Math.min(1, normalized));
  }

  /**
   * 计算单个科室的综合赛道距离
   * @param metrics 科室指标
   * @param allMetrics 所有科室指标（用于计算全局 min/max）
   * @param weights 指标权重
   */
  public mapToTrackDistance(
    metrics: DeptMetrics,
    allMetrics: Map<string, DeptMetrics>,
    weights: MetricWeights
  ): { distance: number; breakdown: ScoreBreakdown[] } {
    // 计算各指标的全局 min/max
    const ranges = this.calculateRanges(allMetrics);

    const breakdown: ScoreBreakdown[] = [];

    // 药占比：越低越好
    const drugRatioNorm = this.normalizeMetric(
      metrics.drugRatio,
      ranges.drugRatio.min,
      ranges.drugRatio.max,
      'lower-better'
    );
    breakdown.push({
      metric: 'drugRatio',
      rawValue: metrics.drugRatio,
      normalizedValue: drugRatioNorm,
      weightedValue: drugRatioNorm * weights.drugRatio,
      direction: 'lower-better'
    });

    // CMI：越高越好
    const cmiNorm = this.normalizeMetric(
      metrics.cmi,
      ranges.cmi.min,
      ranges.cmi.max,
      'higher-better'
    );
    breakdown.push({
      metric: 'cmi',
      rawValue: metrics.cmi,
      normalizedValue: cmiNorm,
      weightedValue: cmiNorm * weights.cmi,
      direction: 'higher-better'
    });

    // 平均住院日：越低越好
    const avgStayNorm = this.normalizeMetric(
      metrics.avgStayDays,
      ranges.avgStayDays.min,
      ranges.avgStayDays.max,
      'lower-better'
    );
    breakdown.push({
      metric: 'avgStayDays',
      rawValue: metrics.avgStayDays,
      normalizedValue: avgStayNorm,
      weightedValue: avgStayNorm * weights.avgStayDays,
      direction: 'lower-better'
    });

    // 手术量：越高越好
    const surgeryNorm = this.normalizeMetric(
      metrics.surgeryCount,
      ranges.surgeryCount.min,
      ranges.surgeryCount.max,
      'higher-better'
    );
    breakdown.push({
      metric: 'surgeryCount',
      rawValue: metrics.surgeryCount,
      normalizedValue: surgeryNorm,
      weightedValue: surgeryNorm * weights.surgeryCount,
      direction: 'higher-better'
    });

    // 门诊量：越高越好
    const outpatientNorm = this.normalizeMetric(
      metrics.outpatientCount,
      ranges.outpatientCount.min,
      ranges.outpatientCount.max,
      'higher-better'
    );
    breakdown.push({
      metric: 'outpatientCount',
      rawValue: metrics.outpatientCount,
      normalizedValue: outpatientNorm,
      weightedValue: outpatientNorm * weights.outpatientCount,
      direction: 'higher-better'
    });

    // 住院量：越高越好
    const inpatientNorm = this.normalizeMetric(
      metrics.inpatientCount,
      ranges.inpatientCount.min,
      ranges.inpatientCount.max,
      'higher-better'
    );
    breakdown.push({
      metric: 'inpatientCount',
      rawValue: metrics.inpatientCount,
      normalizedValue: inpatientNorm,
      weightedValue: inpatientNorm * weights.inpatientCount,
      direction: 'higher-better'
    });

    // 计算总权重
    const totalWeight =
      weights.drugRatio +
      weights.cmi +
      weights.avgStayDays +
      weights.surgeryCount +
      weights.outpatientCount +
      weights.inpatientCount;

    // 加权平均得到最终距离
    const weightedSum = breakdown.reduce((sum, item) => sum + item.weightedValue, 0);
    const distance = totalWeight > 0 ? weightedSum / totalWeight : 0;

    return { distance, breakdown };
  }

  /**
   * 计算所有指标的全局范围
   */
  private calculateRanges(allMetrics: Map<string, DeptMetrics>): {
    drugRatio: { min: number; max: number };
    cmi: { min: number; max: number };
    avgStayDays: { min: number; max: number };
    surgeryCount: { min: number; max: number };
    outpatientCount: { min: number; max: number };
    inpatientCount: { min: number; max: number };
  } {
    const metricsArray = Array.from(allMetrics.values());

    return {
      drugRatio: {
        min: Math.min(...metricsArray.map(m => m.drugRatio)),
        max: Math.max(...metricsArray.map(m => m.drugRatio))
      },
      cmi: {
        min: Math.min(...metricsArray.map(m => m.cmi)),
        max: Math.max(...metricsArray.map(m => m.cmi))
      },
      avgStayDays: {
        min: Math.min(...metricsArray.map(m => m.avgStayDays)),
        max: Math.max(...metricsArray.map(m => m.avgStayDays))
      },
      surgeryCount: {
        min: Math.min(...metricsArray.map(m => m.surgeryCount)),
        max: Math.max(...metricsArray.map(m => m.surgeryCount))
      },
      outpatientCount: {
        min: Math.min(...metricsArray.map(m => m.outpatientCount)),
        max: Math.max(...metricsArray.map(m => m.outpatientCount))
      },
      inpatientCount: {
        min: Math.min(...metricsArray.map(m => m.inpatientCount)),
        max: Math.max(...metricsArray.map(m => m.inpatientCount))
      }
    };
  }

  /**
   * 计算各科室的单项排名
   */
  private calculateRankings(allMetrics: Map<string, DeptMetrics>): Map<string, {
    drugRatio: number;
    cmi: number;
    avgStayDays: number;
    surgeryCount: number;
    outpatientCount: number;
    inpatientCount: number;
  }> {
    const metricsArray = Array.from(allMetrics.values());
    const rankings = new Map<string, { drugRatio: number; cmi: number; avgStayDays: number; surgeryCount: number; outpatientCount: number; inpatientCount: number }>();

    // 药占比排名（越低越好，排名越前）
    const drugRatioSorted = [...metricsArray].sort((a, b) => a.drugRatio - b.drugRatio);
    drugRatioSorted.forEach((m, i) => {
      const existing = rankings.get(m.deptName) || { drugRatio: 0, cmi: 0, avgStayDays: 0, surgeryCount: 0, outpatientCount: 0, inpatientCount: 0 };
      existing.drugRatio = i + 1;
      rankings.set(m.deptName, existing);
    });

    // CMI排名（越高越好，排名越前）
    const cmiSorted = [...metricsArray].sort((a, b) => b.cmi - a.cmi);
    cmiSorted.forEach((m, i) => {
      const existing = rankings.get(m.deptName)!;
      existing.cmi = i + 1;
    });

    // 平均住院日排名（越低越好，排名越前）
    const avgStaySorted = [...metricsArray].sort((a, b) => a.avgStayDays - b.avgStayDays);
    avgStaySorted.forEach((m, i) => {
      const existing = rankings.get(m.deptName)!;
      existing.avgStayDays = i + 1;
    });

    // 手术量排名（越高越好，排名越前）
    const surgerySorted = [...metricsArray].sort((a, b) => b.surgeryCount - a.surgeryCount);
    surgerySorted.forEach((m, i) => {
      const existing = rankings.get(m.deptName)!;
      existing.surgeryCount = i + 1;
    });

    // 门诊量排名（越高越好，排名越前）
    const outpatientSorted = [...metricsArray].sort((a, b) => b.outpatientCount - a.outpatientCount);
    outpatientSorted.forEach((m, i) => {
      const existing = rankings.get(m.deptName)!;
      existing.outpatientCount = i + 1;
    });

    // 住院量排名（越高越好，排名越前）
    const inpatientSorted = [...metricsArray].sort((a, b) => b.inpatientCount - a.inpatientCount);
    inpatientSorted.forEach((m, i) => {
      const existing = rankings.get(m.deptName)!;
      existing.inpatientCount = i + 1;
    });

    return rankings;
  }

  /**
   * 将所有科室指标映射为赛道位置
   */
  public getTrackPositions(allMetrics: Map<string, DeptMetrics>): TrackPosition[] {
    const positions: TrackPosition[] = [];
    const rankings = this.calculateRankings(allMetrics);

    for (const [deptName, metrics] of allMetrics) {
      const { distance, breakdown } = this.mapToTrackDistance(metrics, allMetrics, this.weights);
      const deptRankings = rankings.get(deptName)!;

      positions.push({
        deptName: metrics.deptName,
        deptCode: metrics.deptCode,
        distance,
        rawScore: distance * 100, // 转换为0-100分数
        rankings: deptRankings
      });
    }

    // 按距离降序排列（跑得越远的排在前面）
    positions.sort((a, b) => b.distance - a.distance);

    return positions;
  }

  /**
   * 获取权重配置
   */
  public getWeights(): MetricWeights {
    return { ...this.weights };
  }

  /**
   * 设置权重配置
   */
  public setWeights(weights: MetricWeights): void {
    this.weights = { ...weights };
  }

  /**
   * 验证权重配置是否有效
   */
  public validateWeights(weights: MetricWeights): boolean {
    const values = [
      weights.drugRatio,
      weights.cmi,
      weights.avgStayDays,
      weights.surgeryCount,
      weights.outpatientCount,
      weights.inpatientCount
    ];

    // 所有权重必须为非负数
    if (values.some(v => v < 0)) {
      return false;
    }

    // 至少有一个权重大于0
    if (values.every(v => v === 0)) {
      return false;
    }

    return true;
  }
}

// 导出默认实例工厂函数
export function createMetricsMapper(weights?: MetricWeights): MetricsMapper {
  return new MetricsMapper(weights);
}
