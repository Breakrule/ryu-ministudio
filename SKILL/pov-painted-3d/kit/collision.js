// 3D Spatial Collision Registry, Collision-Aware Waypoint Pathing & Zero-Clipping Audit Gate
// Eliminates character-through-desk/shelf/counter/monitor pass-throughs across all POV scenes.
import * as THREE from "three";

function smoothstep(e0, e1, x) {
  const u = Math.max(0, Math.min(1, (x - e0) / Math.max(1e-6, e1 - e0)));
  return u * u * (3 - 2 * u);
}

function lerpAngle(a, b, k) {
  let diff = ((b - a + Math.PI) % (Math.PI * 2)) - Math.PI;
  if (diff < -Math.PI) diff += Math.PI * 2;
  return a + diff * k;
}

/**
 * Evaluates a collision-free multi-waypoint character path.
 * Each waypoint: { t, pos: [x, y, z], yaw?: number, pose?: string }
 * Returns { pos:[x,y,z], yaw, speed, moving, walkBlend, poseA, poseB, poseBlend, headingYaw }
 * so characters NEVER slide with static legs and NEVER teleport between poses!
 */
export function evaluateWalkPath(waypoints, t, opts = {}) {
  const { turnBlendSec = 0.28, walkThreshold = 0.08 } = opts;
  if (!waypoints || waypoints.length === 0) {
    return { pos: [0, 0, 0], yaw: 0, speed: 0, moving: false, walkBlend: 0, poseA: "stand", poseB: "stand", poseBlend: 0 };
  }
  const first = waypoints[0];
  const last = waypoints[waypoints.length - 1];
  if (t <= first.t) {
    return {
      pos: [...first.pos],
      yaw: first.yaw ?? 0,
      speed: 0,
      moving: false,
      walkBlend: 0,
      poseA: first.pose || "stand",
      poseB: first.pose || "stand",
      poseBlend: 0,
    };
  }
  if (t >= last.t) {
    return {
      pos: [...last.pos],
      yaw: last.yaw ?? 0,
      speed: 0,
      moving: false,
      walkBlend: 0,
      poseA: last.pose || "stand",
      poseB: last.pose || "stand",
      poseBlend: 0,
    };
  }

  let idx = 0;
  for (let i = 0; i < waypoints.length - 1; i++) {
    if (t >= waypoints[i].t && t <= waypoints[i + 1].t) {
      idx = i;
      break;
    }
  }
  const a = waypoints[idx];
  const b = waypoints[idx + 1];
  const dt = Math.max(1e-5, b.t - a.t);
  const raw = (t - a.t) / dt;
  const k = a.linear || b.linear ? raw : smoothstep(0, 1, raw);

  const px = a.pos[0] + (b.pos[0] - a.pos[0]) * k;
  const py = a.pos[1] + (b.pos[1] - a.pos[1]) * k;
  const pz = a.pos[2] + (b.pos[2] - a.pos[2]) * k;

  const dx = b.pos[0] - a.pos[0];
  const dz = b.pos[2] - a.pos[2];
  const segDist = Math.hypot(dx, dz);
  // Derivative of smoothstep at raw is 6 * raw * (1 - raw)
  const deriv = a.linear || b.linear ? 1.0 : 6 * raw * (1 - raw);
  const speed = (segDist * deriv) / dt;
  const moving = segDist > 0.04 && speed > walkThreshold;

  // Smooth walk-cycle fade in/out near segment ends so feet never snap
  const edgeIn = smoothstep(0.0, Math.min(0.28, turnBlendSec / dt), raw);
  const edgeOut = 1.0 - smoothstep(1.0 - Math.min(0.28, turnBlendSec / dt), 1.0, raw);
  const walkBlend = segDist > 0.04 ? Math.min(1, edgeIn * edgeOut * 1.25) : 0;

  let yaw;
  if (segDist > 0.04) {
    const moveYaw = Math.atan2(dx, dz);
    const startYaw = a.yaw ?? moveYaw;
    const endYaw = b.yaw ?? moveYaw;
    if (raw < 0.22) yaw = lerpAngle(startYaw, moveYaw, smoothstep(0, 0.22, raw));
    else if (raw > 0.78) yaw = lerpAngle(moveYaw, endYaw, smoothstep(0.78, 1.0, raw));
    else yaw = moveYaw;
  } else {
    yaw = lerpAngle(a.yaw ?? 0, b.yaw ?? (a.yaw ?? 0), k);
  }

  return {
    pos: [px, py, pz],
    yaw,
    speed,
    moving,
    walkBlend,
    poseA: a.pose || "stand",
    poseB: b.pose || a.pose || "stand",
    poseBlend: k,
  };
}

/**
 * Spatial 3D Obstacle Collider World attached to the scene/engine.
 * Automatically tracks furniture, walls, counters, shelves, monitors, and characters,
 * and powers the automated zero-clipping audit gate inside render.mjs.
 */
export function createColliderWorld() {
  const obstacles = [];
  const actors = [];
  const _tmpBox = new THREE.Box3();
  const _charBox = new THREE.Box3();

  function isObjectVisible(obj) {
    let cur = obj;
    while (cur) {
      if (cur.visible === false) return false;
      cur = cur.parent;
    }
    return true;
  }

  /**
   * Registers a solid 3D prop obstacle (desk, counter, shelf, monitor, locker, bed, etc.).
   * `tags`: e.g. ['desk'], ['chair'], ['shelf'], ['counter'], ['monitor'], ['locker']
   */
  function addObstacle(id, meshOrGroup, opts = {}) {
    obstacles.push({
      id,
      obj: meshOrGroup,
      staticBox: opts.box || null,
      shrink: opts.shrink ?? 0.015,
      tag: opts.tag || "prop",
      ignorePoses: new Set(opts.ignorePoses || []),
      sceneRoot: opts.sceneRoot || null,
    });
  }

  /**
   * Registers an explicit world-space AABB box collider directly from center + size.
   */
  function addBox(id, center, size, opts = {}) {
    const [cx, cy, cz] = center;
    const [w, h, d] = size;
    const box = new THREE.Box3(
      new THREE.Vector3(cx - w / 2, cy - h / 2, cz - d / 2),
      new THREE.Vector3(cx + w / 2, cy + h / 2, cz + d / 2)
    );
    obstacles.push({
      id,
      obj: opts.owner || null,
      staticBox: box,
      shrink: opts.shrink ?? 0.01,
      tag: opts.tag || "prop",
      ignorePoses: new Set(opts.ignorePoses || []),
      sceneRoot: opts.sceneRoot || null,
    });
  }

  /**
   * Registers a character/entity rig for continuous zero-clipping verification.
   */
  function registerActor(id, rig, opts = {}) {
    actors.push({
      id,
      rig,
      radius: opts.radius ?? 0.22,
      ignoreTags: new Set(opts.ignoreTags || []),
    });
  }

  function getObstacleBox(obs) {
    if (obs.sceneRoot && !isObjectVisible(obs.sceneRoot)) return null;
    if (obs.obj && !isObjectVisible(obs.obj)) return null;
    if (obs.staticBox) {
      _tmpBox.copy(obs.staticBox);
    } else if (obs.obj) {
      obs.obj.updateMatrixWorld(true);
      _tmpBox.setFromObject(obs.obj);
    } else {
      return null;
    }
    if (obs.shrink > 0) _tmpBox.expandByScalar(-obs.shrink);
    return _tmpBox;
  }

  function getActorBox(actor) {
    const r = actor.rig;
    if (!r || !r.root || !isObjectVisible(r.root)) return null;
    r.root.updateMatrixWorld(true);
    const pose = r.currentPose || "stand";
    const sc = r.root.scale.x || 1.0;
    const wp = new THREE.Vector3();
    r.root.getWorldPosition(wp);
    const quat = new THREE.Quaternion();
    r.root.getWorldQuaternion(quat);
    const euler = new THREE.Euler().setFromQuaternion(quat, "YXZ");
    const ry = euler.y;

    const h =
      (pose === "crouchHide"
        ? 1.02
        : pose === "sitDesk" || pose === "sitCouch" || pose === "crouchWalk"
        ? 1.36
        : 1.68) * sc;
    const halfW = 0.25 * sc;
    const backD = 0.14 * sc;
    const frontD =
      (pose === "point" || pose === "blockDoor"
        ? 0.50
        : pose === "crouchHide"
        ? 0.28
        : pose === "sitDesk" || pose === "sitCouch"
        ? 0.19
        : 0.18) * sc;

    const s = Math.sin(ry);
    const c = Math.cos(ry);
    let minX = Infinity,
      maxX = -Infinity,
      minZ = Infinity,
      maxZ = -Infinity;
    for (const lx of [-halfW, halfW]) {
      for (const lz of [-backD, frontD]) {
        const wx = wp.x + lx * c + lz * s;
        const wz = wp.z - lx * s + lz * c;
        if (wx < minX) minX = wx;
        if (wx > maxX) maxX = wx;
        if (wz < minZ) minZ = wz;
        if (wz > maxZ) maxZ = wz;
      }
    }
    const minY = pose === "sitDesk" || pose === "sitCouch" ? wp.y + 0.52 * sc : wp.y + 0.04;
    _charBox.set(new THREE.Vector3(minX, minY, minZ), new THREE.Vector3(maxX, wp.y + h, maxZ));
    return _charBox;
  }

  /**
   * Audits all visible actors (and optional POV camera) against every visible scene obstacle.
   * Returns an array of collision violations (empty array = 0 clipping!).
   */
  function audit(camera = null, minOverlapCm = 2.0) {
    const hits = [];
    for (const actor of actors) {
      const cb = getActorBox(actor);
      if (!cb) continue;
      const pose = actor.rig.currentPose || "stand";
      for (const obs of obstacles) {
        if (actor.ignoreTags.has(obs.tag)) continue;
        if (obs.ignorePoses.has(pose)) continue;
        const ob = getObstacleBox(obs);
        if (!ob) continue;
        const ox = Math.min(cb.max.x, ob.max.x) - Math.max(cb.min.x, ob.min.x);
        const oy = Math.min(cb.max.y, ob.max.y) - Math.max(cb.min.y, ob.min.y);
        const oz = Math.min(cb.max.z, ob.max.z) - Math.max(cb.min.z, ob.min.z);
        if (ox * 100 > minOverlapCm && oy * 100 > minOverlapCm && oz * 100 > minOverlapCm) {
          hits.push({
            actor: actor.id,
            pose,
            obstacle: obs.id,
            tag: obs.tag,
            overlapCm: [+(ox * 100).toFixed(1), +(oy * 100).toFixed(1), +(oz * 100).toFixed(1)],
          });
        }
      }
    }
    if (camera) {
      const cp = new THREE.Vector3();
      camera.getWorldPosition(cp);
      const pad = 0.16;
      const camBox = new THREE.Box3(
        new THREE.Vector3(cp.x - pad, cp.y - pad, cp.z - pad),
        new THREE.Vector3(cp.x + pad, cp.y + pad, cp.z + pad)
      );
      for (const obs of obstacles) {
        if (obs.tag === "chair") continue;
        const ob = getObstacleBox(obs);
        if (!ob) continue;
        if (camBox.intersectsBox(ob)) {
          const ox = Math.min(camBox.max.x, ob.max.x) - Math.max(camBox.min.x, ob.min.x);
          const oy = Math.min(camBox.max.y, ob.max.y) - Math.max(camBox.min.y, ob.min.y);
          const oz = Math.min(camBox.max.z, ob.max.z) - Math.max(camBox.min.z, ob.min.z);
          if (ox * 100 > 3 && oy * 100 > 3 && oz * 100 > 3) {
            hits.push({
              actor: "POV_CAMERA",
              pose: "camera",
              obstacle: obs.id,
              tag: obs.tag,
              overlapCm: [+(ox * 100).toFixed(1), +(oy * 100).toFixed(1), +(oz * 100).toFixed(1)],
            });
          }
        }
      }
    }
    return hits;
  }

  return {
    obstacles,
    actors,
    addObstacle,
    addBox,
    registerActor,
    audit,
  };
}
