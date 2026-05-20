/**
 * TrackAnimator 单元测试
 */

import {
  TrackAnimator,
  easeInOutCubic,
  interpolatePosition,
  getAnimationFrames,
} from '../../src/renderer/TrackAnimator';
import { TrackPosition } from '../../src/data/types';

// Mock requestAnimationFrame and cancelAnimationFrame for Node.js environment
global.requestAnimationFrame = jest.fn((callback: FrameRequestCallback) => {
  return setTimeout(() => callback(performance.now()), 16) as unknown as number;
});
global.cancelAnimationFrame = jest.fn((id: number) => {
  clearTimeout(id);
});

describe('TrackAnimator', () => {
  const mockPositions: TrackPosition[] = [
    {
      deptName: '内科',
      deptCode: 'D001',
      distance: 0.8,
      rawScore: 85,
      rankings: {
        drugRatio: 2,
        cmi: 3,
        avgStayDays: 1,
        surgeryCount: 4,
        outpatientCount: 2,
        inpatientCount: 1,
      },
    },
    {
      deptName: '外科',
      deptCode: 'D002',
      distance: 0.6,
      rawScore: 72,
      rankings: {
        drugRatio: 1,
        cmi: 1,
        avgStayDays: 3,
        surgeryCount: 1,
        outpatientCount: 3,
        inpatientCount: 2,
      },
    },
    {
      deptName: '儿科',
      deptCode: 'D003',
      distance: 0.4,
      rawScore: 65,
      rankings: {
        drugRatio: 3,
        cmi: 4,
        avgStayDays: 2,
        surgeryCount: 3,
        outpatientCount: 1,
        inpatientCount: 3,
      },
    },
  ];

  describe('easeInOutCubic', () => {
    it('should return 0 for t=0', () => {
      expect(easeInOutCubic(0)).toBe(0);
    });

    it('should return 1 for t=1', () => {
      expect(easeInOutCubic(1)).toBe(1);
    });

    it('should return 0.5 for t=0.5', () => {
      const result = easeInOutCubic(0.5);
      expect(result).toBeCloseTo(0.5, 5);
    });

    it('should be symmetric', () => {
      const t1 = 0.3;
      const t2 = 0.7;
      const result1 = easeInOutCubic(t1);
      const result2 = easeInOutCubic(t2);
      // At symmetric points around 0.5, the values should sum to 1
      expect(result1 + result2).toBeCloseTo(1, 5);
    });
  });

  describe('interpolatePosition', () => {
    it('should return start value at t=0', () => {
      expect(interpolatePosition(10, 20, 0)).toBe(10);
    });

    it('should return end value at t=1', () => {
      expect(interpolatePosition(10, 20, 1)).toBe(20);
    });

    it('should return midpoint at t=0.5', () => {
      expect(interpolatePosition(10, 20, 0.5)).toBe(15);
    });
  });

  describe('getAnimationFrames', () => {
    it('should generate frames with correct structure', () => {
      const frames = getAnimationFrames(mockPositions, {
        fps: 10,
        duration: 1000,
        easingFn: easeInOutCubic,
      });

      expect(frames.length).toBeGreaterThan(0);
      const firstFrame = frames[0];
      expect(firstFrame).toHaveProperty('timestamp');
      expect(firstFrame).toHaveProperty('positions');
      expect(firstFrame.positions).toBeInstanceOf(Map);
    });

    it('should have first frame at timestamp 0', () => {
      const frames = getAnimationFrames(mockPositions, {
        fps: 10,
        duration: 1000,
      });

      expect(frames[0].timestamp).toBe(0);
    });

    it('should have last frame at duration timestamp', () => {
      const frames = getAnimationFrames(mockPositions, {
        fps: 10,
        duration: 1000,
      });

      const lastFrame = frames[frames.length - 1];
      expect(lastFrame.timestamp).toBe(1000);
    });

    it('should have all departments in each frame', () => {
      const frames = getAnimationFrames(mockPositions, {
        fps: 10,
        duration: 1000,
      });

      for (const frame of frames) {
        expect(frame.positions.size).toBe(3);
        expect(frame.positions.has('内科')).toBe(true);
        expect(frame.positions.has('外科')).toBe(true);
        expect(frame.positions.has('儿科')).toBe(true);
      }
    });

    it('should start all positions at 0', () => {
      const frames = getAnimationFrames(mockPositions, {
        fps: 10,
        duration: 1000,
      });

      const firstFrame = frames[0];
      expect(firstFrame.positions.get('内科')).toBe(0);
      expect(firstFrame.positions.get('外科')).toBe(0);
      expect(firstFrame.positions.get('儿科')).toBe(0);
    });

    it('should end all positions at their target distances', () => {
      const frames = getAnimationFrames(mockPositions, {
        fps: 10,
        duration: 1000,
      });

      const lastFrame = frames[frames.length - 1];
      expect(lastFrame.positions.get('内科')).toBeCloseTo(0.8, 5);
      expect(lastFrame.positions.get('外科')).toBeCloseTo(0.6, 5);
      expect(lastFrame.positions.get('儿科')).toBeCloseTo(0.4, 5);
    });
  });

  describe('TrackAnimator class', () => {
    let animator: TrackAnimator;

    beforeEach(() => {
      animator = new TrackAnimator({
        fps: 60,
        duration: 1000,
      });
    });

    afterEach(() => {
      animator.stop();
    });

    it('should create instance with default config', () => {
      expect(animator).toBeInstanceOf(TrackAnimator);
    });

    it('should set positions correctly', () => {
      animator.setPositions(mockPositions);
      expect(animator.isRunning()).toBe(false);
    });

    it('should update runner position', () => {
      animator.setPositions(mockPositions);
      animator.updateRunnerPosition('内科', 0.5);
      const positions = animator.getCurrentPositions();
      expect(positions.get('内科')).toBe(0.5);
    });

    it('should clamp runner position between 0 and 1', () => {
      animator.setPositions(mockPositions);
      animator.updateRunnerPosition('内科', 1.5);
      let positions = animator.getCurrentPositions();
      expect(positions.get('内科')).toBe(1);

      animator.updateRunnerPosition('外科', -0.5);
      positions = animator.getCurrentPositions();
      expect(positions.get('外科')).toBe(0);
    });

    it('should get config correctly', () => {
      const config = animator.getConfig();
      expect(config.fps).toBe(60);
      expect(config.duration).toBe(1000);
    });

    it('should set config correctly', () => {
      animator.setConfig({ fps: 30, duration: 2000 });
      const config = animator.getConfig();
      expect(config.fps).toBe(30);
      expect(config.duration).toBe(2000);
    });

    it('should reset positions correctly', () => {
      animator.setPositions(mockPositions);
      animator.updateRunnerPosition('内科', 0.7);
      animator.reset();

      const positions = animator.getCurrentPositions();
      expect(positions.get('内科')).toBe(0);
      expect(positions.get('外科')).toBe(0);
      expect(positions.get('儿科')).toBe(0);
    });

    it('should seek to correct progress', () => {
      animator.setPositions(mockPositions);
      animator.seekTo(0.5);

      const positions = animator.getCurrentPositions();
      // With easeInOutCubic, at t=0.5 the factor should be 0.5
      expect(positions.get('内科')).toBeCloseTo(0.4, 1); // 0.5 * 0.8
      expect(positions.get('外科')).toBeCloseTo(0.3, 1); // 0.5 * 0.6
    });

    it('should throw error when animating without positions', async () => {
      await expect(animator.animate()).rejects.toThrow(
        'No positions set. Call setPositions() first.'
      );
    });

    it('should complete animation', async () => {
      animator.setPositions(mockPositions);
      // Use very short duration for testing
      animator.setConfig({ duration: 50 });

      const animationPromise = animator.animate();
      // Wait for animation to complete
      await new Promise((resolve) => setTimeout(resolve, 100));
      await animationPromise;

      const positions = animator.getCurrentPositions();
      expect(positions.get('内科')).toBeCloseTo(0.8, 1);
      expect(positions.get('外科')).toBeCloseTo(0.6, 1);
      expect(positions.get('儿科')).toBeCloseTo(0.4, 1);
    });

    it('should stop animation', async () => {
      animator.setPositions(mockPositions);
      animator.setConfig({ duration: 100 });

      // Start animation and immediately stop it
      const animationPromise = animator.animate();
      animator.stop();

      // Since we stopped immediately, the animation should not complete fully
      // The stop should have set isAnimating to false
      expect(animator.isRunning()).toBe(false);
    }, 10000);
  });
});