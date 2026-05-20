/**
 * 赛道动画引擎 - 实现各科室跑者沿赛道前进的动画效果
 */

import { TrackPosition } from '../data/types';
import { AnimationFrame } from '../engine/types';

export interface AnimatorConfig {
  fps: number;
  duration: number; // milliseconds
  easingFn?: (t: number) => number;
}

const DEFAULT_CONFIG: AnimatorConfig = {
  fps: 60,
  duration: 3000,
  easingFn: easeInOutCubic,
};

/**
 * 缓动函数 - cubic ease-in-out
 */
export function easeInOutCubic(t: number): number {
  if (t < 0.5) {
    return 4 * t * t * t;
  }
  return 1 - Math.pow(-2 * t + 2, 3) / 2;
}

/**
 * 线性插值
 */
export function interpolatePosition(start: number, end: number, t: number): number {
  return start + (end - start) * t;
}

/**
 * 根据动画配置生成所有动画帧
 */
export function getAnimationFrames(
  positions: TrackPosition[],
  config: AnimatorConfig = DEFAULT_CONFIG
): AnimationFrame[] {
  const { fps, duration } = config;
  const totalFrames = Math.floor((fps * duration) / 1000);
  const frames: AnimationFrame[] = [];

  for (let i = 0; i <= totalFrames; i++) {
    const timestamp = (i / totalFrames) * duration;
    const progress = timestamp / duration;
    const easedProgress = config.easingFn ? config.easingFn(progress) : progress;

    const framePositions = new Map<string, number>();
    for (const pos of positions) {
      // 每个科室从 0 开始，动画结束时到达自己的 distance 位置
      const currentDistance = easedProgress * pos.distance;
      framePositions.set(pos.deptName, currentDistance);
    }

    frames.push({
      timestamp,
      positions: framePositions,
    });
  }

  return frames;
}

/**
 * 赛道动画类
 */
export class TrackAnimator {
  private positions: TrackPosition[] = [];
  private currentPositions: Map<string, number> = new Map();
  private animationFrames: AnimationFrame[] = [];
  private currentFrameIndex: number = 0;
  private config: AnimatorConfig;
  private isAnimating: boolean = false;
  private animationId: number | null = null;

  constructor(config: AnimatorConfig = DEFAULT_CONFIG) {
    this.config = { ...DEFAULT_CONFIG, ...config };
  }

  /**
   * 设置赛道位置数据
   */
  setPositions(positions: TrackPosition[]): void {
    this.positions = positions;
    this.currentPositions = new Map<string, number>();
    for (const pos of positions) {
      this.currentPositions.set(pos.deptName, 0);
    }
    this.animationFrames = getAnimationFrames(positions, this.config);
    this.currentFrameIndex = 0;
  }

  /**
   * 更新单个跑者位置
   */
  updateRunnerPosition(deptName: string, position: number): void {
    this.currentPositions.set(deptName, Math.max(0, Math.min(1, position)));
  }

  /**
   * 获取当前位置快照
   */
  getCurrentPositions(): Map<string, number> {
    return new Map(this.currentPositions);
  }

  /**
   * 执行动画
   */
  async animate(): Promise<void> {
    if (this.positions.length === 0) {
      throw new Error('No positions set. Call setPositions() first.');
    }

    this.isAnimating = true;
    const startTime = performance.now();
    const { duration } = this.config;

    return new Promise((resolve) => {
      const step = (currentTime: number) => {
        if (!this.isAnimating) {
          resolve();
          return;
        }

        const elapsed = currentTime - startTime;
        const progress = Math.min(elapsed / duration, 1);
        const easedProgress = this.config.easingFn
          ? this.config.easingFn(progress)
          : progress;

        // 更新所有跑者位置
        for (const pos of this.positions) {
          const currentDistance = easedProgress * pos.distance;
          this.currentPositions.set(pos.deptName, currentDistance);
        }

        if (progress < 1) {
          this.animationId = requestAnimationFrame(step);
        } else {
          // 动画完成，确保最终位置准确
          for (const pos of this.positions) {
            this.currentPositions.set(pos.deptName, pos.distance);
          }
          this.isAnimating = false;
          resolve();
        }
      };

      this.animationId = requestAnimationFrame(step);
    });
  }

  /**
   * 停止动画
   */
  stop(): void {
    this.isAnimating = false;
    if (this.animationId !== null) {
      cancelAnimationFrame(this.animationId);
      this.animationId = null;
    }
  }

  /**
   * 重置动画到初始状态
   */
  reset(): void {
    this.stop();
    this.currentPositions = new Map<string, number>();
    for (const pos of this.positions) {
      this.currentPositions.set(pos.deptName, 0);
    }
    this.currentFrameIndex = 0;
  }

  /**
   * 获取动画配置
   */
  getConfig(): AnimatorConfig {
    return { ...this.config };
  }

  /**
   * 设置动画配置
   */
  setConfig(config: Partial<AnimatorConfig>): void {
    this.config = { ...DEFAULT_CONFIG, ...config };
    // 重新生成动画帧
    if (this.positions.length > 0) {
      this.animationFrames = getAnimationFrames(this.positions, this.config);
    }
  }

  /**
   * 检查是否正在动画
   */
  isRunning(): boolean {
    return this.isAnimating;
  }

  /**
   * 获取当前帧索引
   */
  getCurrentFrameIndex(): number {
    return this.currentFrameIndex;
  }

  /**
   * 跳转到指定进度
   */
  seekTo(progress: number): void {
    const clampedProgress = Math.max(0, Math.min(1, progress));
    const easedProgress = this.config.easingFn
      ? this.config.easingFn(clampedProgress)
      : clampedProgress;

    for (const pos of this.positions) {
      const currentDistance = easedProgress * pos.distance;
      this.currentPositions.set(pos.deptName, currentDistance);
    }
  }
}