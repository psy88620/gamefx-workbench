/* FX_turnflip — 방향 전환 스쿼시 (turn squash)
 * 설명: 좌우 전환 때 바로 뒤집지 말고 가로로 납작해졌다 펴지며 돌기
 * 호스트가 줄 것: 캐릭터 그리기 가로 배율(좌우 뒤집기 값)과 세로 배율, 게임 dt
 * 파라미터: 켜기/끄기 (LIVE 단위 'on')
 * 작업대 원본(scene-arena.js stepWalk): 방향 전환 0.12초 동안
 *   가로 배율 kf = 이전방향 × cos(π·u)  (1 → 0 → -1, 가운데서 납작),
 *   세로 배율 sy = 1 + 0.18·sin(π·u)    (납작할 때 살짝 길쭉 — 부피감)
 *   꺼져 있으면 즉시 kf = 새 방향
 */
var FX_turnflip = (function () {
  var defaults = { duration: 0.12, stretch: 0.18, enabled: true };

  function create(opts) {
    var o = Object.assign({}, defaults, opts);
    var face = o.facing || 1, from = face, t = -1;
    return {
      // 새 방향(+1 오른쪽, -1 왼쪽). 안 주면 반대로
      trigger: function (dir) {
        dir = dir == null ? -face : dir; if (dir === face && t < 0) return;
        from = face; face = dir; t = o.enabled ? 0 : -1;
      },
      update: function (g) { if (t >= 0) { t += g; if (t >= o.duration) t = -1; } },
      turning: function () { return t >= 0; },
      facing: function () { return face; },
      // 그리기 배율: { sx: 좌우(부호 포함), sy }
      scale: function () {
        if (t < 0) return { sx: face, sy: 1 };
        var u = t / o.duration;
        return { sx: from * Math.cos(Math.PI * u), sy: 1 + o.stretch * Math.sin(Math.PI * u) };
      }
    };
  }

  return { id: 'turnflip', needs: ['캐릭터 그리기 가로·세로 배율', '게임 dt'], liveParam: null, defaults: defaults, create: create };
})();
if (typeof module !== 'undefined') module.exports = FX_turnflip;

/* 사용 예
 * var tf = FX_turnflip.create({ facing: 1 });
 * onInput: if (moveX !== 0 && Math.sign(moveX) !== tf.facing()) tf.trigger(Math.sign(moveX));
 * frame: tf.update(g); var s = tf.scale(); ctx.save(); ctx.translate(p.x, p.footY); ctx.scale(s.sx, s.sy); drawHero(); ctx.restore();
 */
