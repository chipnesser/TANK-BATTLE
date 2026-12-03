/* Optional tilt steering. Owns permissions, listeners and the steering curve only;
   it never reads or changes the game world or normal input state.

   Model: the device is a steering wheel. Tilting it like a wheel (screen stays
   facing you, one edge dips) steers the hull. Throttle is NOT read from tilt;
   the game takes throttle from the left thumb. Neutral is "level" (gravity has
   no sideways component in the visible screen), so how far forward or back the
   device is held never matters and no calibration is required. Calibrate only
   adds a small offset for players who hold the device slightly crooked. */
(function (root) {
  "use strict";

  function createMotionControls({ host = root, onChange = () => {} } = {}) {
    const STALE_MS = 2500;
    const START_TIMEOUT_MS = 3500;
    const DEADZONE_DEG = 3;
    const FULL_LOCK_DEG = 24;
    const MAX_OFFSET_DEG = 25;
    const OFF_STATUS = "Tilt steering off — joystick and keyboard ready.";
    let enabled = false;
    let pending = false;
    let permissionGranted = false;
    let generation = 0;
    let watchdog = null;
    let sample = null;
    let offset = 0;
    let steer = 0;
    let startedAt = 0;
    let status = OFF_STATUS;

    const supported = () => host.isSecureContext === true && typeof host.DeviceOrientationEvent === "function";
    const now = () => host.performance.now();
    const screenAngle = () => host.screen?.orientation?.angle ?? host.orientation ?? 0;
    const clamp = (value, limit = 1) => Math.max(-limit, Math.min(limit, value));

    function change(message) {
      status = message;
      onChange();
    }

    function disable(message = OFF_STATUS) {
      generation += 1;
      enabled = pending = false;
      sample = null;
      steer = 0;
      host.removeEventListener("deviceorientation", onOrientation);
      if (watchdog !== null) host.clearInterval(watchdog);
      watchdog = null;
      change(message);
    }

    // Wheel angle: the sideways component of gravity in the visible screen's axes.
    // asin(sideways) is stable whether the device is held upright, reclined or
    // flat, unlike an atan2 against the screen normal, which explodes near upright.
    function wheelAngle(beta, gamma, angle) {
      const radians = Math.PI / 180;
      const b = beta * radians;
      const g = gamma * radians;
      const a = angle * radians;
      const x = -Math.cos(b) * Math.sin(g);
      const y = Math.sin(b);
      const sx = x * Math.cos(a) + y * Math.sin(a);
      return Math.asin(clamp(-sx)) / radians;
    }

    function onOrientation(event) {
      if (!enabled || host.document?.hidden || !Number.isFinite(event.beta) || !Number.isFinite(event.gamma)) return;
      const first = !sample;
      sample = { wheel: wheelAngle(event.beta, event.gamma, screenAngle()), at: now() };
      if (first) {
        pending = false;
        change("Tilt steering on — tilt like a wheel to turn; left thumb drives.");
      }
    }

    function checkFreshness() {
      if (!enabled) return;
      if ((sample && now() - sample.at > STALE_MS) || (!sample && now() - startedAt > START_TIMEOUT_MS)) {
        disable("No tilt readings — use the joystick or keyboard. Tap Tilt to retry.");
      }
    }

    async function enable() {
      if (enabled || pending) return enabled;
      if (!supported()) {
        disable("Tilt unavailable here — joystick and keyboard remain ready. Tilt needs HTTPS and sensor support.");
        return false;
      }
      const request = ++generation;
      pending = true;
      change("Requesting motion access — you can keep using normal controls.");
      try {
        // Called directly from the button gesture, before any asynchronous work.
        const permission = host.DeviceOrientationEvent.requestPermission;
        if (!permissionGranted && typeof permission === "function") {
          const result = await permission.call(host.DeviceOrientationEvent);
          if (request !== generation) return false;
          if (result !== "granted") {
            disable("Motion access declined — joystick and keyboard remain ready.");
            return false;
          }
        }
        if (request !== generation) return false;
        permissionGranted = true;
        enabled = true;
        sample = null;
        steer = 0;
        startedAt = now();
        host.addEventListener("deviceorientation", onOrientation);
        watchdog = host.setInterval(checkFreshness, 500);
        change("Waiting for tilt readings…");
        return true;
      } catch (error) {
        if (request === generation) disable("Motion access unavailable — joystick and keyboard remain ready.");
        return false;
      }
    }

    // Treat the current hold as straight ahead (bounded, so a bad tap can't invert steering).
    function recenter() {
      if (!enabled || !sample || now() - sample.at > STALE_MS) {
        checkFreshness();
        return false;
      }
      offset = clamp(sample.wheel, MAX_OFFSET_DEG);
      steer = 0;
      change("Straight ahead set — tilt like a wheel to turn.");
      return true;
    }

    function read(dt) {
      checkFreshness();
      if (!enabled || !sample || host.document?.hidden) return { turn: 0, move: 0 };
      const angle = sample.wheel - offset;
      const t = clamp(Math.max(0, Math.abs(angle) - DEADZONE_DEG) / (FULL_LOCK_DEG - DEADZONE_DEG));
      // Gentle near center for fine aiming, full lock without a wrist-breaking angle.
      const target = Math.sign(angle) * Math.pow(t, 1.35);
      steer += (target - steer) * Math.min(1, Math.max(0, dt) * 10);
      return { turn: clamp(steer), move: 0 };
    }

    return {
      enable, disable, recenter, read,
      // Pause/focus loss cancels a pending permission request and stops sensors.
      reset: disable,
      get supported() { return supported(); },
      get enabled() { return enabled; },
      get pending() { return pending; },
      get calibrated() { return enabled && !!sample; },
      get offset() { return offset; },
      get status() { return status; },
    };
  }

  if (typeof module !== "undefined" && module.exports) module.exports = { createMotionControls };
  else root.createMotionControls = createMotionControls;
})(typeof window !== "undefined" ? window : globalThis);
