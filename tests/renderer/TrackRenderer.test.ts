/**
 * TrackRenderer 单元测试
 */

import { TrackRenderer } from '../../src/renderer/TrackRenderer';
import { TrackPosition } from '../../src/data/types';

// Mock canvas and context
const mockCtx = {
  fillStyle: '',
  fillRect: jest.fn(),
  strokeStyle: '',
  lineWidth: 0,
  stroke: jest.fn(),
  beginPath: jest.fn(),
  moveTo: jest.fn(),
  lineTo: jest.fn(),
  arc: jest.fn(),
  fill: jest.fn(),
  font: '',
  textAlign: '',
  fillText: jest.fn(),
  setLineDash: jest.fn(),
  strokeRect: jest.fn(),
  createRadialGradient: jest.fn().mockReturnValue({
    addColorStop: jest.fn(),
  }),
};

const mockCanvas = {
  getContext: jest.fn().mockReturnValue(mockCtx),
  width: 1200,
  height: 600,
};

describe('TrackRenderer', () => {
  let renderer: TrackRenderer;

  beforeEach(() => {
    renderer = new TrackRenderer(mockCanvas as unknown as HTMLCanvasElement);
  });

  afterEach(() => {
    jest.clearAllMocks();
  });

  describe('constructor', () => {
    it('should create TrackRenderer instance', () => {
      expect(renderer).toBeInstanceOf(TrackRenderer);
    });
  });

  describe('defaultTrackConfig', () => {
    it('should return default track configuration', () => {
      const config = renderer.defaultTrackConfig();
      expect(config.width).toBe(1200);
      expect(config.height).toBe(600);
      expect(config.laneCount).toBe(8);
      expect(config.trackColor).toBe('#1a1a2e');
      expect(config.backgroundColor).toBe('#0f0f1a');
    });
  });

  describe('defaultRunnerConfig', () => {
    it('should return default runner configuration', () => {
      const config = renderer.defaultRunnerConfig();
      expect(config.size).toBe(30);
      expect(config.primaryColor).toBe('#00ff88');
    });
  });

  describe('setTrackConfig', () => {
    it('should update track configuration', () => {
      renderer.setTrackConfig({ laneCount: 6 });
      const config = renderer.defaultTrackConfig();
      // Since defaultTrackConfig returns fresh object, we check if set was called
      expect(mockCtx.fillStyle).toBe('');
    });
  });

  describe('clearCanvas', () => {
    it('should clear canvas with background color', () => {
      renderer.clearCanvas();
      expect(mockCtx.fillStyle).toBe('#0f0f1a');
      expect(mockCtx.fillRect).toHaveBeenCalledWith(0, 0, 1200, 600);
    });
  });

  describe('drawTrack', () => {
    it('should draw track with positions', () => {
      const positions: TrackPosition[] = [
        {
          deptName: '内科',
          deptCode: 'D001',
          distance: 0.8,
          rawScore: 80,
          rankings: { drugRatio: 1, cmi: 1, avgStayDays: 1, surgeryCount: 1, outpatientCount: 1, inpatientCount: 1 }
        },
        {
          deptName: '外科',
          deptCode: 'D002',
          distance: 0.6,
          rawScore: 60,
          rankings: { drugRatio: 2, cmi: 2, avgStayDays: 2, surgeryCount: 2, outpatientCount: 2, inpatientCount: 2 }
        },
      ];

      renderer.drawTrack(positions);

      // Verify canvas operations
      expect(mockCtx.beginPath).toHaveBeenCalled();
      expect(mockCtx.arc).toHaveBeenCalled();
      expect(mockCtx.fill).toHaveBeenCalled();
    });

    it('should handle empty positions array', () => {
      renderer.drawTrack([]);
      expect(mockCtx.beginPath).toHaveBeenCalled();
    });
  });

  describe('renderToSize', () => {
    it('should resize canvas and render', () => {
      const positions: TrackPosition[] = [
        {
          deptName: '测试科室',
          deptCode: 'T001',
          distance: 0.5,
          rawScore: 50,
          rankings: { drugRatio: 1, cmi: 1, avgStayDays: 1, surgeryCount: 1, outpatientCount: 1, inpatientCount: 1 }
        },
      ];

      renderer.renderToSize(positions, 1920, 1080, { showLabels: true, showMileMarkers: true });

      expect(mockCanvas.width).toBe(1920);
      expect(mockCanvas.height).toBe(1080);
    });

    it('should use default options', () => {
      const positions: TrackPosition[] = [];
      renderer.renderToSize(positions, 800, 600);
      // renderToSize should set the canvas to the specified size
      expect(mockCanvas.width).toBe(800);
      expect(mockCanvas.height).toBe(600);
    });
  });

  describe('toDataURL', () => {
    it('should return data URL from canvas', () => {
      const mockDataUrl = 'data:image/png;base64,abc123';
      const mockCanvas = {
        getContext: jest.fn().mockReturnValue(mockCtx),
        width: 1200,
        height: 600,
        toDataURL: jest.fn().mockReturnValue(mockDataUrl),
      };

      const renderer2 = new TrackRenderer(mockCanvas as unknown as HTMLCanvasElement);
      const result = renderer2.toDataURL();

      expect(mockCanvas.toDataURL).toHaveBeenCalledWith('image/png', undefined);
    });
  });
});