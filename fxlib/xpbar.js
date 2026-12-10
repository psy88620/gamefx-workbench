/* FX_xpbar — 경험치 넘침 (XP bar overflow)
 * 설명: 레벨업 시 바가 끝까지 찼다 비고 남은 만큼 다시 차오름
 * 호스트가 줄 것: 경험치 획득 이벤트, 레벨별 필요량(need 함수), 2D 캔버스(바), 레벨업 콜백, 실제 dt
 * 파라미터: 켜기/끄기 (LIVE 단위 'on')
 * 작업대 원본(scene-horde.js): 필요량 = 8 + 레벨·3. 보이는 바(show)는 목표 비율로
 *   show += (목표 - show)·min(1, 7·dt) 로 따라감. 경험치가 필요량을 넘으면 바를 초당 2씩 더 밀어
 *   끝(0.999)까지 채운 뒤에야 레벨업: 경험치 -= 필요량, 레벨 +1, show = 0, 바 0.6초 흰색 번쩍,
 *   '레벨 N' 글자, 소리 660→1320Hz. 그다음 남은 경험치만큼 다시 차오름.
 *   꺼져 있으면 즉시 레벨업하고 바가 바로 목표 값으로 점프
 */
var FX_xpbar = (function () {
  var defaults = { need: function (lvl) { return 8 + lvl * 3; }, follow: 7, overflowSpeed: 2, flash: 0.6, enabled: true };

  function create(opts) {
    var o = Object.assign({}, defaults, opts);
    var xp = 0, lvl = o.level || 1, show = 0, flash = 0;
    var api = {
      trigger: function (amount) { xp += amount == null ? 1 : amount; },
      update: function (dt) {
        var need = o.need(lvl);
        if (xp >= need) {
          if (!o.enabled) { xp -= need; lvl++; if (o.onLevel) o.onLevel(lvl); }
          else if (show >= 0.999) { xp -= need; lvl++; show = 0; flash = o.flash; if (o.onLevel) o.onLevel(lvl); }
        }
        need = o.need(lvl);
        var target = Math.min(1, xp / need);
        show = o.enabled ? show + (target - show) * Math.min(1, o.follow * dt) : target;
        if (o.enabled && xp >= need) show = Math.min(1, show + o.overflowSpeed * dt);
        flash -= dt;
      },
      level: function () { return lvl; },
      xp: function () { return xp; },
      fill: function () { return show; },
      draw: function (ctx, x, y, w) {
        x = x || 0; y = y == null ? 440 : y; w = w || 800;
        ctx.fillStyle = '#11163a'; ctx.fillRect(x, y, w, 10);
        ctx.fillStyle = flash > 0 ? '#ffffff' : '#5dffa8'; ctx.fillRect(x, y + 2, w * show, 6);
      }
    };
    return api;
  }

  return { id: 'xpbar', needs: ['경험치 획득 이벤트', '레벨별 필요량', '2D 캔버스(바)', '레벨업 콜백'], liveParam: null, defaults: defaults, create: create };
})();
if (typeof module !== 'undefined') module.exports = FX_xpbar;

/* 사용 예
 * var xb = FX_xpbar.create({ onLevel: function (lv) { say('레벨 ' + lv); playLevelUp(); } });
 * onGemPickup: xb.trigger(1);
 * frame: xb.update(dt); xb.draw(ctx, 0, 440, 800);
 */
