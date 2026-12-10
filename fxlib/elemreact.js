/* FX_elemreact — 원소 반응 (elemental reaction)
 * 설명: 두 상태가 겹치면 새 효과(화상+빙결=증기 폭발)와 전용 글자
 * 호스트가 줄 것: 공격의 원소, 대상의 상태 저장소(이 모듈 인스턴스를 대상마다 하나), 추가 피해·글자(콜백),
 *   2D 캔버스(증기·상태 표시), 게임 dt
 * 파라미터: 켜기/끄기 (LIVE 단위 'on')
 * 작업대 원본(scene-arena.js hit): 기사는 매 타격 불 ↔ 얼음을 번갈아 씀.
 *   대상에 다른 원소 상태가 있으면 반응: 추가 피해 +12, 강타 취급(boom), 상태 지움, '증기 폭발' 글자,
 *   흰 증기 14개(±30px에 흩어져 vx ±120, vy -160~-40, 반지름 10~18, 수명 0.5~0.9).
 *   같은 원소거나 상태가 없으면 상태 = {원소, 2.2초}. 상태 표시는 불(주황 #ff8a3d 불꽃)·얼음(하늘 #7fd6ff 조각)
 * 차이: 작업대는 불·얼음 두 가지 고정. 여기서는 reactions 표로 원소 쌍 → 이름·추가 피해를 바꿀 수 있음
 */
var FX_elemreact = (function () {
  var defaults = { statusTime: 2.2, reactions: { 'fire+ice': { name: '증기 폭발', bonus: 12, color: '255,255,255' } } };
  function rnd(a, b) { return a + Math.random() * (b - a); }

  function create(opts) {
    var o = Object.assign({}, defaults, opts);
    var st = null, puffs = [], time = 0;
    function lookup(a, b) { return o.reactions[a + '+' + b] || o.reactions[b + '+' + a] || null; }
    return {
      // el: 이번 공격의 원소, x, y: 대상 중심. 돌려주는 값: 반응이면 {name, bonus}, 아니면 null
      trigger: function (el, x, y) {
        el = el || 'fire'; x = x || 0; y = y || 0;
        var r = st && st.el !== el ? lookup(st.el, el) : null;
        if (r) {
          st = null;
          for (var i = 0; i < 14; i++) puffs.push({ x: x + rnd(-30, 30), y: y + rnd(-30, 20), vx: rnd(-120, 120), vy: rnd(-160, -40), r: rnd(10, 18), t: 0, life: rnd(0.5, 0.9), c: r.color || '255,255,255' });
          if (o.onReact) o.onReact(r);
          return r;
        }
        st = { el: el, t: o.statusTime };
        return null;
      },
      status: function () { return st ? st.el : null; },
      clear: function () { st = null; },
      update: function (g) {
        time += g;
        if (st && (st.t -= g) <= 0) { var old = st.el; st = null; if (o.onExpire) o.onExpire(old); }
        var k = Math.pow(0.92, g * 60);
        for (var i = puffs.length - 1; i >= 0; i--) { var p = puffs[i]; if ((p.t += g) >= p.life) { puffs.splice(i, 1); continue; } p.x += p.vx * g; p.y += p.vy * g; p.vx *= k; p.vy *= k; }
      },
      // cx, cy: 대상 몸 가운데 (상태 표시용)
      draw: function (ctx, cx, cy) {
        if (st && cx != null) {
          var f = st.el === 'fire';
          ctx.fillStyle = f ? 'rgba(255,120,40,.38)' : 'rgba(120,210,255,.42)'; ctx.beginPath(); ctx.ellipse(cx, cy, 30, 54, 0, 0, Math.PI * 2); ctx.fill();
          ctx.fillStyle = f ? '#ff8a3d' : '#dff6ff';
          for (var i = 0; i < 3; i++) {
            var u = (time * 1.6 + i / 3) % 1, x = cx - 14 + i * 14;
            if (f) { ctx.beginPath(); ctx.moveTo(x - 5, cy + 40 - u * 70); ctx.lineTo(x, cy + 26 - u * 70); ctx.lineTo(x + 5, cy + 40 - u * 70); ctx.fill(); }
            else ctx.fillRect(x - 3, cy - 20 + i * 18, 6, 6);
          }
        }
        puffs.forEach(function (p) { var u = p.t / p.life; ctx.fillStyle = 'rgba(' + p.c + ',' + (0.7 * (1 - u)) + ')'; ctx.beginPath(); ctx.arc(p.x, p.y, p.r * (1 + u), 0, Math.PI * 2); ctx.fill(); });
      }
    };
  }

  return { id: 'elemreact', needs: ['공격 원소', '대상별 상태(인스턴스 하나씩)', '추가 피해·글자 콜백', '2D 캔버스', '게임 dt'], liveParam: null, defaults: defaults, create: create };
})();
if (typeof module !== 'undefined') module.exports = FX_elemreact;

/* 사용 예
 * var er = FX_elemreact.create({ onReact: function (r) { say(r.name); } });
 * onHit: var r = er.trigger(weapon.element, enemy.x, enemy.y - 100); if (r) dmg += r.bonus;
 * frame: er.update(g); er.draw(ctx, enemy.x, enemy.y - 80);
 */
