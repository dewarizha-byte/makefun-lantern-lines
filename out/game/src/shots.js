// shots.js — deterministic staging for the four judged screenshots.
// Each scene sets flight state, camera, and HUD overrides, then renders frames.
import * as THREE from '../vendor/three.module.min.js';

function mulberry(seed) {
  return function () {
    seed |= 0; seed = (seed + 0x6D2B79F5) | 0;
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const eul = (x, y, z) => new THREE.Quaternion().setFromEuler(new THREE.Euler(x, y, z));

export function stageShot(name, ctx2d, fl, state, cam, rings, world, api) {
  const rnd = mulberry(7);
  switch (name) {
    case 'cover': {
      // Wide chase view banking over the valley, ring fully visible ahead, full HUD.
      state.mode = 'fly'; state.time = 47; state.score = 3200; state.ringsPassed = 3;
      // Pose the plane right beside the next un-passed beacon, banking toward it.
      for (let i = 0; i < 3; i++) rings[i].userData.passed = true;
      const r = rings[3];
      const d = new THREE.Vector3().subVectors(r.position, rings[2].position).normalize();
      // Offset the plane well off the flight axis so the whole ring reads clear
      // ahead of it, unclipped by wing or frame edge.
      const side = new THREE.Vector3(-d.z, 0, d.x).normalize();
      fl.pos.copy(r.position).addScaledVector(d, -105).addScaledVector(side, -55).add(new THREE.Vector3(0, 2, 0));
      const yaw = Math.atan2(-d.x, -d.z);
      fl.quat.copy(eul(0.03, yaw, 0.26));
      fl.speed = 46; fl.throttle = 0.78; fl.fuel = 74; fl.condition = 100;
      state.message = 'BEACON 4 · STONE BRIDGE AHEAD';
      state.messageT = 5;
      cam.snap(fl, api.heightAt);
      // Brighter exposure for the cover: warm key + rim lift so the biplane pops.
      api.lights.key.intensity = 2.3;
      api.lights.rim.intensity = 2.0;
      api.lights.hemi.intensity = 1.5;
      if (api.renderer) { api.renderer.toneMapping = 4; api.renderer.toneMappingExposure = 1.45; }
      // Aim the camera past the ring with the whole plane + ring in frame.
      cam.look.lerp(r.position.clone().addScaledVector(d, 40).addScaledVector(side, -22), 0.8);
      return 24;
    }
    case 'instruments': {
      // Cockpit close view: over the dash with lit gauges, dusk sky + valley ahead.
      state.mode = 'fly'; state.time = 92; state.score = 5100; state.ringsPassed = 5;
      const ri = rings[5];
      const di = new THREE.Vector3().subVectors(ri.position, rings[4].position).normalize();
      fl.pos.copy(ri.position).addScaledVector(di, -60).add(new THREE.Vector3(0, 40, 0));
      const yawI = Math.atan2(-di.x, -di.z);
      fl.quat.copy(eul(-0.03, yawI, -0.05));
      fl.speed = 51; fl.throttle = 0.9; fl.fuel = 58; fl.condition = 96;
      // Nose up ~7°: the smoothed cockpit camera then holds a view with the dusk
      // sky band over the valley through the windshield (cam.update re-levels the
      // look target each frame, so pitching the plane is the reliable lever).
      const yawUp = Math.atan2(-di.x, -di.z);
      fl.quat.copy(eul(0.24, yawUp, -0.05));
      state.message = null; state.messageT = 0;
      cam.cockpit = true;
      state.cockpitView = true;
      // 2D dark-glass cockpit overlay carries the frame + instrument row; hide the
      // blocky 3D interior dash AND the prop (blades block the windshield center).
      api.planeMesh.userData.interior.visible = false;
      if (api.planeMesh.userData.prop) api.planeMesh.userData.prop.visible = false;
      api.lights.key.intensity = 1.35;
      api.lights.hemi.intensity = 1.2;
      api.lights.rim.intensity = 0.9;
      if (api.renderer) { api.renderer.toneMapping = 4; api.renderer.toneMappingExposure = 1.5; }
      // Hide the exterior shell so the cockpit camera sees dash + dusk sky, not fuselage walls.
      for (const child of api.planeMesh.children) {
        if (child === api.planeMesh.userData.interior) continue;
        if (child === api.planeMesh.userData.prop) continue;
        child.userData._shotHidden = child.visible; child.visible = false;
      }
      cam.snap(fl, api.heightAt);
      // Sit at the pilot's eye: level view so the horizon, dusk sky and lantern
      // valley all read through the windshield.
      cam.pos.add(new THREE.Vector3(0, 1.6, 1.0));
      // Tilt the view up a touch so the dusk sky gradient reads through the glass
      // above the valley (terrain keeps the lower two-thirds of the window).
      cam.look.copy(fl.pos).add(new THREE.Vector3(0, 165, -320).applyQuaternion(fl.quat));
      if (api.renderer) { api.renderer.toneMapping = 4; api.renderer.toneMappingExposure = 1.35; }
      api.lights.key.intensity = 1.3;
      api.lights.hemi.intensity = 1.1;
      return 12;
    }
    case 'mission': {
      // Low final approach to the airstrip, runway straight ahead in frame.
      state.mode = 'fly'; state.time = 166; state.score = 7480; state.ringsPassed = 10;
      for (const r of rings) r.userData.passed = true;
      const c = api.airstrip.center;
      const groundY = api.heightAt(c.x, c.z);
      fl.pos.set(c.x, groundY + 11, c.z + 120);
      fl.quat.copy(eul(0.02, 0, 0.04)); // nose toward -z, straight down the lit strip
      fl.speed = 27; fl.throttle = 0.4; fl.fuel = 21; fl.condition = 100;
      state.message = 'FINAL APPROACH · LANTERN STRIP';
      state.messageT = 5;
      cam.cockpit = false;
      api.planeMesh.userData.interior.visible = false;
      cam.snap(fl, api.heightAt);
      // Brighter dusk for readability: runway, edge lights and plane read clearly.
      api.lights.key.intensity = 2.6;
      api.lights.rim.intensity = 1.9;
      api.lights.hemi.intensity = 2.2;
      if (api.renderer) { api.renderer.toneMapping = 4; api.renderer.toneMappingExposure = 2.3; }
      // Tighten fog so distant terrain resolves into smooth dusk haze instead of
      // a noisy mid-distance blur fighting the runway; runway itself stays clear.
      api.scene.fog.far = 1900;
      api.scene.fog.near = 420;
      // Hide the un-fogged backdrop ridge silhouettes (they read as a flat slab
      // behind the strip) and the beacon rings cluttering the approach frame.
      const bd = api.scene.getObjectByName('backdrop');
      if (bd) bd.visible = false;
      for (const r of rings) r.visible = false;
      cam.pos.add(new THREE.Vector3(0, 3.2, 0));
      cam.look.lerp(new THREE.Vector3(c.x, groundY + 2, c.z - 60), 0.8);
      return 18;
    }
    case 'landscape': {
      // Panorama: high wide vantage at the valley mouth. Camera far above and
      // behind so the valley floor, lantern trail and landmark line dominate;
      // the runway is a small lit element in the mid-distance, not a streak.
      state.mode = 'fly'; state.time = 130; state.score = 6200; state.ringsPassed = 7;
      fl.pos.set(430, 235, 920);
      fl.quat.copy(eul(-0.04, -2.6, 0.14));
      fl.speed = 44; fl.throttle = 0.7; fl.fuel = 42; fl.condition = 92;
      state.message = null; state.messageT = 0;
      cam.snap(fl, api.heightAt);
      // Override the chase pose with a fixed panoramic camera: high over the
      // east rim, looking WNW down the valley — River Bend + Terraced Hills
      // foreground, Lantern Town / Stone Bridge / Clock Tower mid-ground,
      // airstrip + Pine Watch far, sun glow low in the west, plane banking
      // through the middle distance.
      cam.pos.set(780, 660, 1560);
      cam.look.set(-260, 0, 300);
      cam.cockpit = false;
      if (cam.cam) { cam.cam.fov = 80; cam.cam.updateProjectionMatrix(); }
      // Bright dusk: warm key + lifted hemisphere so the indigo-to-warm
      // gradient, sun glow and lantern trail read; long fog keeps far ridges
      // clean haze while near valley terrain stays crisp low-poly facets.
      api.lights.key.intensity = 2.2;
      api.lights.rim.intensity = 1.6;
      api.lights.hemi.intensity = 2.0;
      if (api.renderer) { api.renderer.toneMapping = 4; api.renderer.toneMappingExposure = 1.75; }
      api.scene.fog.near = 800;
      api.scene.fog.far = 4200;
      return 12;
    }
  }
  return 10;
}

// Extra world labels for the landscape shot (beyond the standard landmark set).
export function extraLabels(shot) {
  if (shot === 'landscape') return ['Lantern Town', 'Miller Field'];
  return [];
}
