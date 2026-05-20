/**
 * MetricsMapper 单元测试
 */

import { MetricsMapper } from '../../src/engine/MetricsMapper';
import { DeptMetrics } from '../../src/data/types';

describe('MetricsMapper', () => {
  let mapper: MetricsMapper;

  // 测试数据
  const mockMetrics = new Map<string, DeptMetrics>([
    ['内科', {
      deptName: '内科',
      deptCode: 'D001',
      drugRatio: 0.32,
      cmi: 1.15,
      avgStayDays: 8.5,
      surgeryCount: 342,
      outpatientCount: 4521,
      inpatientCount: 856,
      month: '2026-04'
    }],
    ['外科', {
      deptName: '外科',
      deptCode: 'D002',
      drugRatio: 0.28,
      cmi: 1.48,
      avgStayDays: 7.2,
      surgeryCount: 687,
      outpatientCount: 3215,
      inpatientCount: 623,
      month: '2026-04'
    }],
    ['儿科', {
      deptName: '儿科',
      deptCode: 'D004',
      drugRatio: 0.38,
      cmi: 0.92,
      avgStayDays: 6.2,
      surgeryCount: 189,
      outpatientCount: 5842,
      inpatientCount: 678,
      month: '2026-04'
    }]
  ]);

  beforeEach(() => {
    mapper = new MetricsMapper();
  });

  describe('normalizeMetric', () => {
    it('应该正确归一化越高越好的指标', () => {
      // CMI: min=0.92, max=1.48
      // 1.48 归一化后应为 1
      const result = mapper.normalizeMetric(1.48, 0.92, 1.48, 'higher-better');
      expect(result).toBeCloseTo(1.0, 2);
    });

    it('应该正确归一化越低越好的指标', () => {
      // 药占比: min=0.28, max=0.38
      // 0.28 归一化后应为 1（最低=最好）
      const result = mapper.normalizeMetric(0.28, 0.28, 0.38, 'lower-better');
      expect(result).toBe(1.0);
    });

    it('应该处理边界情况（min===max）', () => {
      const result = mapper.normalizeMetric(5, 5, 5, 'higher-better');
      expect(result).toBe(0.5);
    });

    it('应该确保结果在0-1范围内', () => {
      const result1 = mapper.normalizeMetric(0.5, 0, 1, 'higher-better');
      expect(result1).toBeGreaterThanOrEqual(0);
      expect(result1).toBeLessThanOrEqual(1);

      const result2 = mapper.normalizeMetric(0.5, 0, 1, 'lower-better');
      expect(result2).toBeGreaterThanOrEqual(0);
      expect(result2).toBeLessThanOrEqual(1);
    });
  });

  describe('mapToTrackDistance', () => {
    it('应该计算综合赛道距离', () => {
      const metrics = mockMetrics.get('外科')!;
      const result = mapper.mapToTrackDistance(metrics, mockMetrics, mapper.getWeights());

      expect(result.distance).toBeGreaterThan(0);
      expect(result.distance).toBeLessThanOrEqual(1);
      expect(result.breakdown).toHaveLength(6);
    });

    it('breakdown应包含所有6个指标', () => {
      const metrics = mockMetrics.get('内科')!;
      const result = mapper.mapToTrackDistance(metrics, mockMetrics, mapper.getWeights());

      const metricNames = result.breakdown.map(b => b.metric);
      expect(metricNames).toContain('drugRatio');
      expect(metricNames).toContain('cmi');
      expect(metricNames).toContain('avgStayDays');
      expect(metricNames).toContain('surgeryCount');
      expect(metricNames).toContain('outpatientCount');
      expect(metricNames).toContain('inpatientCount');
    });
  });

  describe('getTrackPositions', () => {
    it('应该返回所有科室的赛道位置', () => {
      const positions = mapper.getTrackPositions(mockMetrics);

      expect(positions).toHaveLength(3);
      expect(positions.map(p => p.deptName)).toContain('内科');
      expect(positions.map(p => p.deptName)).toContain('外科');
      expect(positions.map(p => p.deptName)).toContain('儿科');
    });

    it('应该按距离降序排列', () => {
      const positions = mapper.getTrackPositions(mockMetrics);

      for (let i = 1; i < positions.length; i++) {
        expect(positions[i - 1].distance).toBeGreaterThanOrEqual(positions[i].distance);
      }
    });

    it('每个位置应包含排名信息', () => {
      const positions = mapper.getTrackPositions(mockMetrics);

      for (const pos of positions) {
        expect(pos.rankings).toBeDefined();
        expect(pos.rankings.drugRatio).toBeGreaterThan(0);
        expect(pos.rankings.cmi).toBeGreaterThan(0);
        expect(pos.rankings.avgStayDays).toBeGreaterThan(0);
        expect(pos.rankings.surgeryCount).toBeGreaterThan(0);
        expect(pos.rankings.outpatientCount).toBeGreaterThan(0);
        expect(pos.rankings.inpatientCount).toBeGreaterThan(0);
      }
    });
  });

  describe('validateWeights', () => {
    it('应该验证有效权重', () => {
      const validWeights = {
        drugRatio: 1.0,
        cmi: 1.0,
        avgStayDays: 1.0,
        surgeryCount: 1.0,
        outpatientCount: 1.0,
        inpatientCount: 1.0
      };
      expect(mapper.validateWeights(validWeights)).toBe(true);
    });

    it('应该拒绝负数权重', () => {
      const invalidWeights = {
        drugRatio: -1.0,
        cmi: 1.0,
        avgStayDays: 1.0,
        surgeryCount: 1.0,
        outpatientCount: 1.0,
        inpatientCount: 1.0
      };
      expect(mapper.validateWeights(invalidWeights)).toBe(false);
    });

    it('应该拒绝全零权重', () => {
      const zeroWeights = {
        drugRatio: 0,
        cmi: 0,
        avgStayDays: 0,
        surgeryCount: 0,
        outpatientCount: 0,
        inpatientCount: 0
      };
      expect(mapper.validateWeights(zeroWeights)).toBe(false);
    });
  });

  describe('defaultWeights', () => {
    it('应该返回均等权重', () => {
      const weights = mapper.defaultWeights();

      expect(weights.drugRatio).toBe(1.0);
      expect(weights.cmi).toBe(1.0);
      expect(weights.avgStayDays).toBe(1.0);
      expect(weights.surgeryCount).toBe(1.0);
      expect(weights.outpatientCount).toBe(1.0);
      expect(weights.inpatientCount).toBe(1.0);
    });
  });
});
