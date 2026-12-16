// Tandem, drawn live in SVG. The shape arrays, timings and maths come from the Blender model
// (tangee-animation-prompt.md); don't tune them here. app.js puts empty .tg-mascot spans in its HTML
// and the observer at the bottom brings them to life.
(function () {
  "use strict";
  var PROFILE = [0.6856,0,0.8942,0.002,0.9548,0.008,1.001,0.021,1.044,0.04,1.0823,0.065,1.1151,0.094,1.1413,0.127,1.1602,0.163,1.1713,0.201,1.1743,0.23,1.1726,0.26,1.1664,0.288,1.1578,0.311,1.1401,0.343,1.0987,0.415,0.6202,1.223,0.4259,1.549,0.385,1.618,0.3622,1.655,0.3469,1.675,0.3254,1.698,0.3014,1.72,0.275,1.741,0.2465,1.759,0.2161,1.775,0.1839,1.789,0.1504,1.801,0.1157,1.811,0.0801,1.818,0.0441,1.822,0,1.824];
  var EYE_OPEN = "-0.1,-0.105,-0.1,-0.096,-0.1,-0.087,-0.1,-0.079,-0.1,-0.07,-0.1,-0.061,-0.1,-0.052,-0.1,-0.044,-0.1,-0.035,-0.1,-0.026,-0.1,-0.018,-0.1,-0.009,-0.1,0,-0.1,0.009,-0.1,0.018,-0.1,0.026,-0.1,0.035,-0.1,0.044,-0.1,0.052,-0.1,0.061,-0.1,0.07,-0.1,0.079,-0.1,0.087,-0.1,0.096,-0.1,0.105,-0.097,0.127,-0.09,0.148,-0.078,0.167,-0.062,0.183,-0.043,0.195,-0.022,0.202,-0,0.205,0.022,0.202,0.043,0.195,0.062,0.183,0.078,0.167,0.09,0.148,0.097,0.127,0.1,0.105,0.1,0.096,0.1,0.087,0.1,0.079,0.1,0.07,0.1,0.061,0.1,0.052,0.1,0.044,0.1,0.035,0.1,0.026,0.1,0.018,0.1,0.009,0.1,0,0.1,-0.009,0.1,-0.018,0.1,-0.026,0.1,-0.035,0.1,-0.044,0.1,-0.052,0.1,-0.061,0.1,-0.07,0.1,-0.079,0.1,-0.087,0.1,-0.096,0.1,-0.105,0.097,-0.127,0.09,-0.148,0.078,-0.167,0.062,-0.183,0.043,-0.195,0.022,-0.202,0,-0.205,-0.022,-0.202,-0.043,-0.195,-0.062,-0.183,-0.078,-0.167,-0.09,-0.148,-0.097,-0.127";
  var EYE_CLOSED = "-0.095,-0.158,-0.095,-0.158,-0.095,-0.158,-0.095,-0.158,-0.095,-0.158,-0.095,-0.158,-0.095,-0.158,-0.095,-0.158,-0.095,-0.158,-0.095,-0.158,-0.095,-0.158,-0.095,-0.158,-0.095,-0.158,-0.095,-0.158,-0.095,-0.158,-0.095,-0.158,-0.095,-0.158,-0.095,-0.158,-0.095,-0.158,-0.095,-0.158,-0.095,-0.158,-0.095,-0.158,-0.095,-0.158,-0.095,-0.158,-0.095,-0.158,-0.092,-0.136,-0.085,-0.116,-0.074,-0.099,-0.059,-0.084,-0.041,-0.072,-0.021,-0.065,-0,-0.063,0.021,-0.065,0.041,-0.072,0.059,-0.084,0.074,-0.099,0.085,-0.116,0.092,-0.136,0.095,-0.158,0.095,-0.158,0.095,-0.158,0.095,-0.158,0.095,-0.158,0.095,-0.158,0.095,-0.158,0.095,-0.158,0.095,-0.158,0.095,-0.158,0.095,-0.158,0.095,-0.158,0.095,-0.158,0.095,-0.158,0.095,-0.158,0.095,-0.158,0.095,-0.158,0.095,-0.158,0.095,-0.158,0.095,-0.158,0.095,-0.158,0.095,-0.158,0.095,-0.158,0.095,-0.158,0.095,-0.158,0.092,-0.179,0.085,-0.199,0.074,-0.216,0.059,-0.231,0.041,-0.243,0.021,-0.25,0,-0.252,-0.021,-0.25,-0.041,-0.243,-0.059,-0.231,-0.074,-0.216,-0.085,-0.199,-0.092,-0.179";
  var EYE_HAPPY = "-0.115,-0.01,-0.108,-0.002,-0.1,0.005,-0.091,0.012,-0.082,0.018,-0.073,0.024,-0.063,0.028,-0.053,0.033,-0.043,0.036,-0.032,0.039,-0.022,0.041,-0.011,0.042,0,0.042,0.011,0.042,0.022,0.041,0.032,0.039,0.043,0.036,0.053,0.033,0.063,0.028,0.073,0.024,0.082,0.018,0.091,0.012,0.1,0.005,0.108,-0.002,0.115,-0.01,0.12,-0.018,0.124,-0.026,0.126,-0.036,0.125,-0.045,0.122,-0.054,0.118,-0.062,0.111,-0.069,0.103,-0.075,0.095,-0.078,0.086,-0.08,0.076,-0.079,0.067,-0.076,0.059,-0.072,0.052,-0.066,0.049,-0.062,0.045,-0.059,0.041,-0.056,0.037,-0.053,0.033,-0.05,0.029,-0.048,0.024,-0.046,0.019,-0.045,0.015,-0.044,0.01,-0.043,0.005,-0.042,0,-0.042,-0.005,-0.042,-0.01,-0.043,-0.015,-0.044,-0.019,-0.045,-0.024,-0.046,-0.029,-0.048,-0.033,-0.05,-0.037,-0.053,-0.041,-0.056,-0.045,-0.059,-0.049,-0.062,-0.052,-0.066,-0.059,-0.072,-0.067,-0.076,-0.076,-0.079,-0.086,-0.08,-0.095,-0.078,-0.103,-0.075,-0.111,-0.069,-0.118,-0.062,-0.122,-0.054,-0.125,-0.045,-0.126,-0.036,-0.124,-0.026,-0.12,-0.018";
  var EYE_AT = [[0.9518,-0.1582,-0.2629,-0.3021,-0.1332,0.5589,-0.8185,-0.9406,0.2764,0.814,0.5108,0.6165],
    [0.9278,-0.2299,0.2939,0.3134,0.3697,0.459,-0.8079,-0.8615,0.0509,0.8582,0.5108,0.7362]];
  var CAM_Y = -8.2, CAM_Z = 1.02, FOCAL = 85 / 36 * 512;
  // How far he turns (radians): side to side, tipping down and up, and how far his eyes slide around
  // the cone (radians) and up or down it (Blender units, along its side, SLOPE: radius change per unit up).
  var TURN = 0.38, TIP_DOWN = 0.3, TIP_UP = 0.2, SLIDE = 0.2, RISE = 0.12, SLOPE = -0.592;
  var IDLE_MS = 3500, BREATH_MS = 3800;
  var stillMotion = window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)");
  var faces = [], pointer = null, pointerAt = 0, looping = false, rings = {};
  // Moods, set with data-mood on the span (change it any time and he eases into it).
  //   lean: degrees, pivoting at his feet. tall: stretch. wide: bigger eyes. shut: asleep. wink: one lid.
  //   joy: ^^ eyes. hop: [height, hopping time, repeat every] (ms). spots: where he glances when idle.
  //   own: ignores the pointer and only looks at his spots. scan: reads line by line.
  var MOODS = {
    listening: { lean: 5, tall: 1.05, wide: 0.16, spots: [[0, 0], [0, 0], [0, 0], [0.25, -0.15], [-0.25, -0.15]] },
    thinking: { lean: -7, own: true, spots: [[0.55, -0.9], [-0.55, -0.9], [0.1, -1]] },
    reading: { own: true, scan: true, spots: [[0, 0]] },
    curious: { lean: -8, tall: 1.03, wide: 0.1, spots: [[0.4, -0.7], [-0.4, -0.7], [0, 0]] },
    happy: { joy: 1, tall: 1.03, hop: [12, 900, 5000] },
    celebrate: { joy: 1, tall: 1.05, hop: [34, 1800, 6000] },
    confused: { lean: -10, wink: 0.6, spots: [[0, 0], [0.3, -0.5], [-0.5, 0.1]] },
    sleepy: { own: true, lean: 4, tall: 0.9, shut: 1, spots: [[0, 0.35]] }
  };
  var PLAIN = {}, SCAN_MS = 1700;
  // Little marks around him, big copies only; the CSS shows the ones for his mood.
  var MARKS = '<g class="tg-mark tg-dots"><circle cx="338" cy="168" r="9"/><circle cx="366" cy="140" r="11"/><circle cx="400" cy="108" r="14"/></g>' +
    '<g class="tg-mark tg-what"><text x="338" y="190" font-size="96">?</text></g>' +
    '<g class="tg-mark tg-zzz"><text x="330" y="176" font-size="46">z</text><text x="372" y="134" font-size="60">z</text></g>' +
    '<g class="tg-mark tg-rays"><path d="M126 128l26 26M92 206h38M386 128l-26 26M420 206h-38"/></g>';
  function moodOf(f) { return MOODS[f.m.getAttribute("data-mood")] || PLAIN; }
  // Eases the mood's numbers (k: how far to go this frame, 1 = all the way).
  function blendMood(f, mood, k) {
    var to = { lean: mood.lean || 0, tall: mood.tall || 1, wide: mood.wide || 0, shut: mood.shut || 0, wink: mood.wink || 0 };
    for (var p in to) {
      f.mix[p] += (to[p] - f.mix[p]) * k;
      if (Math.abs(to[p] - f.mix[p]) < 0.002) f.mix[p] = to[p];
    }
  }
  function nums(s) { return s.split(",").map(Number); }
  var eyeShapes = [nums(EYE_OPEN), nums(EYE_CLOSED), nums(EYE_HAPPY)];

  // The body's points: every PROFILE row around n angles (fewer for the small Tandems).
  function ring(n) {
    if (rings[n]) return rings[n];
    var p = [];
    for (var i = 0; i < PROFILE.length; i += 2)
      for (var j = 0; j < n; j++) {
        var a = 2 * Math.PI * j / n;
        p.push(PROFILE[i] * Math.cos(a), PROFILE[i] * Math.sin(a), PROFILE[i + 1]);
      }
    return (rings[n] = p);
  }

  // ---------- the other shapes ----------
  // The cone above came from Blender; these are made here on the same principle: points in 3D, turned and
  // seen by the same camera, with the outline drawn around them. The outline only fits a shape without
  // dents, so the star is five rounded arms, each outlined on its own and filled together. front(x, z)
  // is how far forward his front is at that spot, so the eyes sit on it and slide over it as he looks around.
  // eyes: where each eye sits ([x, z], the second a little higher, like the cone's); slide: how far they move.
  function ball(p, cx, cy, cz, r, n, fine) {   // points on a sphere, pushed onto p
    var rows = Math.max(6, n >> (fine ? 1 : 2)), i, j;
    for (i = 0; i <= rows; i++) {
      var t = Math.PI * i / rows, s = Math.sin(t), z = cz + r * Math.cos(t), k = Math.max(1, Math.round(n * s));
      for (j = 0; j < k; j++) { var a = 2 * Math.PI * j / k; p.push(cx + r * s * Math.cos(a), cy + r * s * Math.sin(a), z); }
    }
    return p;
  }
  var SPHERE_R = 0.98, CUBE_H = 0.86, CUBE_R = 0.32, CUBE_A = CUBE_H - CUBE_R;
  var STAR_R = 1, STAR_MID = 0.42, STAR_TIP = 0.13, STAR_Z = 0.809 * STAR_R + STAR_TIP;
  function onBall(r, cz) { return function (x, z) { return -Math.sqrt(Math.max(0, r * r - x * x - (z - cz) * (z - cz))); }; }
  var SHAPES = {
    sphere: {
      make: function (n) { return [ball([], 0, 0, SPHERE_R, SPHERE_R, n * 2, true)]; },
      front: onBall(SPHERE_R, SPHERE_R), eyes: [[-0.27, 0.9], [0.28, 1.01]], size: 1, slide: 0.22
    },
    cube: {   // a box with rounded edges: a ball at each corner, and the outline around them all
      make: function (n) {
        var p = [], s = [-1, 1];
        s.forEach(function (a) { s.forEach(function (b) { s.forEach(function (c) { ball(p, a * CUBE_A, b * CUBE_A, CUBE_H + c * CUBE_A, CUBE_R, n >> 1); }); }); });
        return [p];
      },
      front: function (x, z) {
        var dx = Math.max(0, Math.abs(x) - CUBE_A), dz = Math.max(0, Math.abs(z - CUBE_H) - CUBE_A);
        return -(CUBE_A + Math.sqrt(Math.max(0, CUBE_R * CUBE_R - dx * dx - dz * dz)));
      },
      eyes: [[-0.28, 0.74], [0.29, 0.86]], size: 1, slide: 0.18
    },
    star: {   // puffy, standing on two points: each arm is the outline around the round middle and its tip
      make: function (n) {
        var mid = ball([], 0, 0, STAR_Z, STAR_MID, n >> 1), arms = [];
        for (var k = 0; k < 5; k++) {
          var a = Math.PI / 2 + 2 * Math.PI * k / 5;
          arms.push(ball(mid.slice(), STAR_R * Math.cos(a), 0, STAR_Z + STAR_R * Math.sin(a), STAR_TIP, n >> 1));
        }
        return arms;
      },
      front: onBall(STAR_MID, STAR_Z), eyes: [[-0.15, STAR_Z - 0.07], [0.16, STAR_Z + 0.03]], size: 0.8, slide: 0.08
    }
  };
  var made = {};
  function partsOf(kind, n) { return made[kind + n] || (made[kind + n] = SHAPES[kind].make(n)); }
  // A span's own data-shape (the choices in Customize), else the one picked for the whole app
  function formOf(f) {
    var k = f.m.getAttribute("data-shape") || document.documentElement.getAttribute("data-shape");
    return SHAPES[k] ? k : "cone";
  }

  // Outline around a set of screen points (x, y pairs): Andrew's monotone chain.
  function outline(xy) {
    var idx = [], n = xy.length / 2, i;
    for (i = 0; i < n; i++) idx.push(i);
    idx.sort(function (a, b) { return xy[2 * a] - xy[2 * b] || xy[2 * a + 1] - xy[2 * b + 1]; });
    function turn(o, a, b) {
      return (xy[2 * a] - xy[2 * o]) * (xy[2 * b + 1] - xy[2 * o + 1]) - (xy[2 * a + 1] - xy[2 * o + 1]) * (xy[2 * b] - xy[2 * o]);
    }
    var lo = [], up = [];
    for (i = 0; i < n; i++) { while (lo.length > 1 && turn(lo[lo.length - 2], lo[lo.length - 1], idx[i]) <= 0) lo.pop(); lo.push(idx[i]); }
    for (i = n - 1; i >= 0; i--) { while (up.length > 1 && turn(up[up.length - 2], up[up.length - 1], idx[i]) <= 0) up.pop(); up.push(idx[i]); }
    return lo.slice(0, -1).concat(up.slice(0, -1));
  }
  function pathOf(xy, order) {
    var s = "";
    for (var i = 0; i < order.length; i++) s += (i ? "L" : "M") + xy[2 * order[i]].toFixed(1) + " " + xy[2 * order[i] + 1].toFixed(1);
    return s + "Z";
  }

  function drawnMascot(m, animated) {
    m.classList.add("tg-drawn");
    m.innerHTML = '<svg viewBox="66 84 380 380" aria-hidden="true" focusable="false"><g class="tg-body"><path class="tg-skin"/>' +
      '<path class="tg-eye"/><path class="tg-eye"/></g>' + (animated ? MARKS : "") + '</svg>';
    var eyes = m.querySelectorAll(".tg-eye");
    var f = { m: m, skin: m.querySelector(".tg-skin"), eyes: [eyes[0], eyes[1]], lively: animated, body: m.querySelector(".tg-body"),
      mix: { lean: 0, tall: 1, wide: 0, shut: 0, wink: 0 }, hop: 0, mood: null, moodAt: 0,
      x: 0, y: 0, tx: 0, ty: 0, wander: 0, blink: 0, happy: 0, happyUntil: 0, key: "", n: 0,
      phase: Math.random() * 6, blinkAt: performance.now() + 1500 + Math.random() * 3000 };
    m._tandem = f; faces.push(f);
    blendMood(f, moodOf(f), 1); f.happy = moodOf(f).joy || 0; pose(f, performance.now());
    if (!looping) { looping = true; requestAnimationFrame(tick); }
    return m;
  }

  // Draws one face at its current turn (f.x, f.y: −1…1, right and down positive), blink and happiness.
  function pose(f, now) {
    var calm = stillMotion && stillMotion.matches;
    var breath = calm || !f.lively ? 0 : Math.sin(2 * Math.PI * now / BREATH_MS + f.phase);
    var lid = f.happy ? 0 : Math.max(f.blink, f.y > 0 ? 0.35 * f.y : 0);   // lids drop a little looking down
    var mix = f.mix;
    var doze = mix.shut * (1 - f.happy);
    if (mix.shut) breath *= 1 + mix.shut;   // deeper breaths asleep
    var kind = formOf(f), form = SHAPES[kind];
    var key = kind + [f.x, f.y, breath, lid, f.happy, f.n, mix.lean, mix.tall, mix.wide, mix.wink, doze, f.hop].map(function (v) { return v.toFixed(3); }).join();
    if (key === f.key) return;
    f.key = key;
    // Mood posture: leans, stretches and hops from his feet.
    var squat = f.hop ? 1 + 0.04 * (f.hop / 34) : 1, high = mix.tall * squat;
    f.body.setAttribute("transform", "translate(256 " + (406 - f.hop).toFixed(1) + ") rotate(" + mix.lean.toFixed(2) + ") scale(" +
      (1 / Math.sqrt(high)).toFixed(4) + " " + high.toFixed(4) + ") translate(-256 -406)");
    var yaw = f.x * TURN, tip = f.y * (f.y > 0 ? TIP_DOWN : TIP_UP);
    var cy = Math.cos(yaw), sy = Math.sin(yaw), cp = Math.cos(tip), sp = Math.sin(tip);
    var wide = 1 - 0.008 * breath, tall = 1 + 0.016 * breath;   // the render's breathing: taller and thinner
    // Body-space point → screen (x, y) pushed onto out.
    function see(x, y, z, out) {
      x *= wide; y *= wide; z *= tall;
      var y1 = y * cp - z * sp, z1 = y * sp + z * cp;
      var x2 = x * cy - y1 * sy, y2 = x * sy + y1 * cy, d = y2 - CAM_Y;
      out.push(256 + FOCAL * x2 / d, 256 - FOCAL * (z1 - CAM_Z) / d);
    }
    var body = form ? partsOf(kind, f.n || 64) : [ring(f.n || 64)];
    f.skin.setAttribute("d", body.map(function (pts) {
      var xy = [];
      for (var i = 0; i < pts.length; i += 3) see(pts[i], pts[i + 1], pts[i + 2], xy);
      return pathOf(xy, outline(xy));
    }).join(""));
    // Eyes: blend the shape keys, place each on the body, then slide it around and along the cone.
    var o = eyeShapes[0], c = eyeShapes[1], h = eyeShapes[2], big = 1 + mix.wide;
    function shapeOf(lid) {
      var s = [];
      for (var i = 0; i < o.length; i++) {
        var p = o[i] + lid * (c[i] - o[i]) + f.happy * (h[i] - o[i]);
        if (doze) p += doze * ((i % 2 ? -h[i] - 0.08 : h[i]) - p);   // asleep: the ^^ eyes upside down
        s.push(p * big);
      }
      return s;
    }
    var shape = shapeOf(lid), winked = mix.wink ? shapeOf(Math.max(lid, mix.wink * (1 - f.happy))) : shape;
    if (form) return form.eyes.forEach(function (at, e) {
      // The spot on his front, and which way is across, up and out there
      var x0 = at[0] + f.x * form.slide, z0 = at[1] - f.y * RISE, y0 = form.front(x0, z0), h = 0.01;
      var gx = (form.front(x0 + h, z0) - form.front(x0 - h, z0)) / (2 * h), gz = (form.front(x0, z0 + h) - form.front(x0, z0 - h)) / (2 * h);
      var nl = Math.hypot(gx, 1, gz), nx = gx / nl, ny = -1 / nl, nz = gz / nl;
      var ux = 1 - nx * nx, uy = -nx * ny, uz = -nx * nz, ul = Math.hypot(ux, uy, uz);
      ux /= ul; uy /= ul; uz /= ul;
      var vx = ny * uz - nz * uy, vy = nz * ux - nx * uz, vz = nx * uy - ny * ux;
      var shown = e ? winked : shape, out = [], order = [];
      for (var k = 0; k < shown.length; k += 2) {
        var u = shown[k] * form.size, v = shown[k + 1] * form.size;
        see(x0 + ux * u + vx * v, y0 + uy * u + vy * v, z0 + uz * u + vz * v, out);
        order.push(k / 2);
      }
      f.eyes[e].setAttribute("d", pathOf(out, order));
    });
    var turnBy = f.x * SLIDE, ct = Math.cos(turnBy), st = Math.sin(turnBy), rise = -f.y * RISE;
    EYE_AT.forEach(function (M, e) {
      var rho = Math.hypot(M[3], M[7]), grow = (rho + SLOPE * rise) / rho, out = [], order = [], shown = e ? winked : shape;
      for (var k = 0; k < shown.length; k += 2) {
        var u = shown[k], v = shown[k + 1];
        var x = (M[0] * u + M[1] * v + M[3]) * grow, y = (M[4] * u + M[5] * v + M[7]) * grow, z = M[8] * u + M[9] * v + M[11] + rise;
        see(x * ct - y * st, x * st + y * ct, z, out);
        order.push(k / 2);
      }
      f.eyes[e].setAttribute("d", pathOf(out, order));
    });
  }

  function tick(now) {
    faces = faces.filter(function (f) { return f.m.isConnected; });
    if (!faces.length) { looping = false; return; }
    var calm = stillMotion && stillMotion.matches;
    var idle = !pointer || now - pointerAt > IDLE_MS;
    faces.forEach(function (f) {
      var r = f.m.getBoundingClientRect();
      if (!r.width || r.bottom < 0 || r.top > innerHeight) return;   // hidden or off screen
      f.n = r.width > 60 ? 64 : 32;
      var mood = moodOf(f), watching = !idle && f.m.hasAttribute("data-follow");
      if (mood !== f.mood) { f.mood = mood; f.moodAt = now; f.wander = 0; }
      var since = now - f.moodAt;
      if (mood.scan && !f.lively && since > SCAN_MS * 3) mood = PLAIN;   // small copies read three lines, then rest
      if (mood.scan && !calm) {
        // Along the line, then quickly back to the start of the next. Small ones look up at the page, big ones down.
        f.tx = -0.7 + 1.4 * Math.min(1, since % SCAN_MS / (SCAN_MS * 0.8)); f.ty = f.lively ? 0.6 : -0.5;
      } else if (mood.own && calm) { f.tx = mood.spots[0][0]; f.ty = mood.spots[0][1]; }
      else if (watching && !mood.own) {
        // Look from his eyes' spot on screen toward the pointer, fully turned 2.5 faces away.
        var ex = r.left + r.width / 2, ey = r.top + r.height * 0.62;
        var dx = pointer.x - ex, dy = pointer.y - ey, d = Math.hypot(dx, dy) || 1;
        var reach = Math.max(140, r.width * 2.5), k = Math.min(1, d / reach) / d;
        f.tx = dx * k; f.ty = Math.max(-1, Math.min(1, dy * k * 1.2));
      } else if (calm) { f.tx = f.ty = 0; }
      else if (now > f.wander) {
        // Nobody's pointing: glance around now and then, mostly back at you.
        var spots = mood.spots || [[0, 0], [0, 0], [-0.8, 0.1], [0.8, 0.1], [-0.4, -0.6], [0.5, -0.5], [0.3, 0.7], [-0.3, 0.6]];
        var s = spots[Math.floor(Math.random() * spots.length)];
        f.tx = s[0]; f.ty = s[1]; f.wander = now + 1200 + Math.random() * 1800;
      }
      // (A copy drawn while the pointer is moving starts out facing it, so screen redraws don't jerk him.)
      var dt = Math.min(0.1, (now - (f.last || now)) / 1000), ease = calm || (!f.last && watching) ? 1 : Math.min(1, dt * 8);
      f.last = now;
      f.x += (f.tx - f.x) * ease; f.y += (f.ty - f.y) * ease;
      // Blinks timed like the render's: shut in 67 ms, held 67 ms, open in 133 ms; now and then twice.
      if (!calm && now > f.blinkAt) {
        var t = now - f.blinkAt;
        f.blink = t < 67 ? t / 67 : t < 133 ? 1 : t < 267 ? 1 - (t - 133) / 133 : 0;
        if (t >= 267) f.blinkAt = now + (Math.random() < 0.2 ? 120 : 2500 + Math.random() * 3500);
      } else f.blink = 0;
      blendMood(f, mood, calm ? 1 : Math.min(1, dt * 7));
      var hop = mood.hop, beat = hop ? since % hop[2] : 0;
      f.hop = hop && !calm && beat < hop[1] ? hop[0] * Math.abs(Math.sin(Math.PI * beat / 450)) : 0;
      var joy = now < f.happyUntil || mood.joy ? 1 : 0;
      f.happy = calm ? joy : f.happy + (joy - f.happy) * Math.min(1, dt * 14);
      if (Math.abs(f.happy - joy) < 0.01) f.happy = joy;
      pose(f, now);
    });
    requestAnimationFrame(tick);
  }

  function track(e) { pointer = { x: e.clientX, y: e.clientY }; pointerAt = performance.now(); }
  document.addEventListener("pointermove", track, { passive: true });
  document.addEventListener("pointerdown", track, { passive: true });
  document.documentElement.addEventListener("pointerleave", function () { pointer = null; });

  // While typing in the message box he watches the text cursor, as if it were the pointer
  // (so after IDLE_MS without typing he glances around again).
  var MIRROR = ["boxSizing", "width", "paddingTop", "paddingRight", "paddingBottom", "paddingLeft", "borderTopWidth",
    "borderRightWidth", "borderBottomWidth", "borderLeftWidth", "fontFamily", "fontSize", "fontWeight", "fontStyle",
    "letterSpacing", "lineHeight", "textTransform", "wordSpacing", "textIndent", "tabSize"];
  function caretPoint(ta) {
    var cs = getComputedStyle(ta), div = document.createElement("div"), span = document.createElement("span");
    MIRROR.forEach(function (p) { div.style[p] = cs[p]; });
    div.style.cssText += ";position:absolute;visibility:hidden;top:0;left:-9999px;white-space:pre-wrap;overflow-wrap:break-word;overflow:hidden";
    if (ta.tagName === "INPUT") div.style.whiteSpace = "pre";
    var at = ta.selectionEnd == null ? ta.value.length : ta.selectionEnd;
    div.textContent = ta.value.slice(0, at);
    span.textContent = ta.value.slice(at) || ".";
    div.appendChild(span); document.body.appendChild(div);
    var r = ta.getBoundingClientRect();
    var p = { x: r.left + ta.clientLeft + span.offsetLeft - ta.scrollLeft,
              y: r.top + ta.clientTop + span.offsetTop - ta.scrollTop + span.offsetHeight / 2 };
    div.remove();
    if (ta.tagName === "INPUT") {   // one line, centered in the box
      p.x = Math.min(r.right, Math.max(r.left, p.x)); p.y = r.top + r.height / 2;
    }
    return p;
  }
  function followCaret(e) {
    var ta = e.target;
    if (!ta || !ta.matches || !ta.matches("[data-mascot-watch]")) return;
    pointer = caretPoint(ta); pointerAt = performance.now();
  }
  ["input", "keyup", "focusin"].forEach(function (t) { document.addEventListener(t, followCaret, true); });

  // Tapping Tandem makes him wiggle.
  function wiggle(e) {
    var spot = e.target.closest(".tg-mascot"); if (!spot) return;
    var m = spot;
    if (m._tandem) m._tandem.happyUntil = performance.now() + 1100;   // ^^ eyes while he wiggles
    if (!m.animate || (window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches)) return;
    m.style.transformOrigin = "50% 85%";   // his feet, so squashes and landings happen on the ground
    var pick; do { pick = Math.floor(Math.random() * TAPS.length); } while (TAPS.length > 1 && pick === lastTap);
    lastTap = pick;
    if (m._tap) m._tap.cancel();   // a quick second tap starts the next one straight away
    var t = TAPS[pick];
    m._tap = m.animate(t.frames, { duration: t.ms, easing: t.easing || "ease-in-out" });
  }
  // What he does when tapped: a different one each time, never the same twice in a row.
  // Moves are in % of his own size, so the small and big Tandems move alike.
  function tf(x, y, sx, sy, r) { return { transform: "translate(" + x + "%," + y + "%) scale(" + sx + "," + sy + ") rotate(" + r + "deg)" }; }
  var TAPS = [
    { name: "wiggle", ms: 650, frames: [0, -14, 12, -9, 7, -4, 0].map(function (d) { return tf(0, 0, 1, 1, d); }) },
    { name: "squish", ms: 700, easing: "cubic-bezier(.3,.7,.4,1)", frames: [tf(0, 0, 1, 1, 0), tf(0, 0, 1.3, 0.62, 0), tf(0, 0, 0.86, 1.18, 0), tf(0, 0, 1.08, 0.94, 0), tf(0, 0, 0.98, 1.02, 0), tf(0, 0, 1, 1, 0)] },
    { name: "jump", ms: 850, frames: [
      Object.assign(tf(0, 0, 1, 1, 0), { offset: 0 }), Object.assign(tf(0, 0, 1.18, 0.8, 0), { offset: 0.16 }),
      Object.assign(tf(0, -42, 0.9, 1.14, 0), { offset: 0.45, easing: "ease-in" }), Object.assign(tf(0, 0, 1.2, 0.82, 0), { offset: 0.72 }),
      Object.assign(tf(0, 0, 0.96, 1.04, 0), { offset: 0.86 }), Object.assign(tf(0, 0, 1, 1, 0), { offset: 1 })] },
    { name: "flip", ms: 950, frames: [
      Object.assign(tf(0, 0, 1, 1, 0), { offset: 0 }), Object.assign(tf(0, 0, 1.15, 0.82, 0), { offset: 0.14 }),
      Object.assign(tf(0, -48, 1, 1, 180), { offset: 0.48 }), Object.assign(tf(0, 0, 1, 1, 360), { offset: 0.8 }),
      Object.assign(tf(0, 0, 1.14, 0.86, 360), { offset: 0.9 }), Object.assign(tf(0, 0, 1, 1, 360), { offset: 1 })] },
    { name: "hops", ms: 900, frames: [tf(0, 0, 1, 1, 0), tf(0, -16, 0.95, 1.05, 0), tf(0, 0, 1.08, 0.93, 0), tf(0, -12, 0.96, 1.04, 0), tf(0, 0, 1.06, 0.95, 0), tf(0, -6, 0.98, 1.02, 0), tf(0, 0, 1, 1, 0)] },
    { name: "shiver", ms: 600, easing: "linear", frames: [0, -6, 6, -6, 6, -5, 5, -3, 3, 0].map(function (x) { return tf(x, 0, 1, 1, 0); }) },
    { name: "boing", ms: 750, easing: "cubic-bezier(.3,1.6,.5,1)", frames: [tf(0, 0, 1, 1, 0), tf(0, 0, 1.28, 1.28, 0), tf(0, 0, 0.92, 0.92, 0), tf(0, 0, 1, 1, 0)] },
    { name: "peek", ms: 1000, frames: [tf(0, 0, 1, 1, 0), tf(-14, 0, 1, 1, -12), tf(-14, 0, 1, 1, -12), tf(14, 0, 1, 1, 12), tf(14, 0, 1, 1, 12), tf(0, 0, 1, 1, 0)] },
    { name: "dizzy", ms: 1100, frames: [0, 1, 2, 3, 4, 5, 6, 7, 8].map(function (i) { var a = i / 8 * 4 * Math.PI, k = 1 - i / 8; return tf(Math.sin(a) * 8 * k, Math.cos(a) * 4 * k - 4 * k, 1, 1, Math.sin(a) * 10 * k); }) }
  ];
  var lastTap = -1;
  document.addEventListener("click", wiggle);

  // Brings every .tg-mascot span in the page to life, including ones put back after being removed.
  // data-still marks small copies that shouldn't breathe; data-mood sets his mood;
  // data-follow makes him watch the pointer and text cursor (the others only glance around).
  function wake() {
    document.querySelectorAll(".tg-mascot").forEach(function (m) {
      if (!m._tandem) return drawnMascot(m, !m.hasAttribute("data-still"));
      if (faces.indexOf(m._tandem) < 0) faces.push(m._tandem);
      if (!looping) { looping = true; requestAnimationFrame(tick); }
    });
  }
  new MutationObserver(wake).observe(document.body, { childList: true, subtree: true });
  wake();
})();
