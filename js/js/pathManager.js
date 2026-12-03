/**
 * pathManager.js
 * Arc-length parameterized multi-path system so enemies travel smoothly
 * at consistent speed across turns and multiple spawn points.
 */
window.EF = window.EF || {};

window.EF.PathManager = class PathManager {
  constructor() {
    this.paths = [];
  }

  setPaths(rawPaths) {
    this.paths = rawPaths.map((waypoints) => this.buildPath(waypoints));
  }

  buildPath(waypoints) {
    const segments = [];
    let totalLength = 0;

    for (let i = 0; i < waypoints.length - 1; i++) {
      const [x1, y1] = waypoints[i];
      const [x2, y2] = waypoints[i + 1];
      const dx = x2 - x1;
      const dy = y2 - y1;
      const len = Math.hypot(dx, dy);
      if (len < 0.001) continue;
      segments.push({
        x1, y1, x2, y2,
        len,
        startDist: totalLength,
        endDist: totalLength + len,
        angle: Math.atan2(dy, dx)
      });
      totalLength += len;
    }

    return {
      waypoints,
      segments,
      totalLength,
      spawnPoint: waypoints[0],
      endPoint: waypoints[waypoints.length - 1]
    };
  }

  getPathCount() {
    return this.paths.length;
  }

  getPathLength(pathIndex) {
    const p = this.paths[pathIndex];
    return p ? p.totalLength : 1;
  }

  sampleAtDistance(pathIndex, dist) {
    const path = this.paths[pathIndex];
    if (!path || path.segments.length === 0) {
      return { x: 0, y: 0, angle: 0, progress: 0 };
    }

    const clamped = Math.max(0, Math.min(dist, path.totalLength));
    for (let i = 0; i < path.segments.length; i++) {
      const seg = path.segments[i];
      if (clamped <= seg.endDist || i === path.segments.length - 1) {
        const localT = seg.len > 0 ? (clamped - seg.startDist) / seg.len : 0;
        const t = Math.max(0, Math.min(1, localT));
        return {
          x: seg.x1 + (seg.x2 - seg.x1) * t,
          y: seg.y1 + (seg.y2 - seg.y1) * t,
          angle: seg.angle,
          progress: path.totalLength > 0 ? clamped / path.totalLength : 1
        };
      }
    }
    const last = path.endPoint;
    return { x: last[0], y: last[1], angle: 0, progress: 1 };
  }
};
