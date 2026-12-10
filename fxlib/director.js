/* FX_director — AI 디렉터 (pacing director)
 * 설명: 긴장도를 재서 몰아칠 때와 쉬게 할 때를 정하고 스폰을 조절
 * 호스트가 줄 것: 적 생성 함수(spawn 콜백), 게임 dt. (선택) 긴장도 0~1
 * 파라미터: 켜기/끄기 (LIVE 단위 'on')
 * 작업대 원본(scene-horde.js rate/stepDirector): 세 단계를 돌며 초당 스폰 수를 정함.
 *   고조(build) 8초: 0.6 → 3.0 으로 직선 증가 (0.6 + 2.4·min(1, t/8))
 *   정점(peak) 4초: 3.6
 *   휴식(relax) 6초: 0.3   → 다시 고조
 *   꺼져 있으면 1.4로 고정. 스폰은 누적값이 1을 넘을 때마다 한 마리(최대 90)
 *   최근 150프레임의 스폰률을 hist에 남겨 그래프로 그림
 * 차이: 작업대는 시간만으로 단계를 바꿈(실제로 긴장도를 재지 않음). 여기서는 같은 시간표를 기본으로 하고,
 *   trigger(긴장도)를 주면 정점 중 긴장도가 tensionCap(0.85)을 넘을 때 바로 휴식으로 넘어가는 선택 기능을 더함
 */
var FX_director = (function () {
  var defaults = { buildTime: 8, peakTime: 4, relaxTime: 6, buildFrom: 0.6, buildTo: 3.0, peakRate: 3.6, relaxRate: 0.3, fixedRate: 1.4, maxAlive: 90, histLen: 150, tensionCap: 0.85, enabled: true };

  function create(opts) {
    var o = Object.assign({}, defaults, opts);
    var ph = 'build', t = 0, acc = 0, tension = 0, hist = [];
    var api = {
      rate: function () {
        if (!o.enabled) return o.fixedRate;
        if (ph === 'build') return o.buildFrom + (o.buildTo - o.buildFrom) * Math.min(1, t / o.buildTime);
        return ph === 'peak' ? o.peakRate : o.relaxRate;
      },
      phase: function () { return ph; },
      history: function () { return hist; },
      // 선택: 긴장도 0~1 (예: 플레이어 피해량·주변 적 수)
      trigger: function (v) { tension = v == null ? 1 : v; },
      // alive: 지금 살아 있는 적 수. 이번 프레임 생성할 마리 수를 돌려주고 spawn 콜백도 부름
      update: function (g, alive) {
        t += g;
        if (ph === 'build' && t > o.buildTime) { ph = 'peak'; t = 0; }
        else if (ph === 'peak' && (t > o.peakTime || tension > o.tensionCap)) { ph = 'relax'; t = 0; tension = 0; }
        else if (ph === 'relax' && t > o.relaxTime) { ph = 'build'; t = 0; }
        var r = api.rate(); hist.push(r); if (hist.length > o.histLen) hist.shift();
        acc += r * g; var n = 0, a = alive || 0;
        while (acc > 1) { acc--; if (a + n < o.maxAlive) { n++; if (o.spawn) o.spawn(); } }
        return n;
      },
      // 작은 그래프 (작업대 HUD와 같은 모양)
      draw: function (ctx, x, y) {
        x = x == null ? 624 : x; y = y == null ? 380 : y;
        ctx.fillStyle = 'rgba(17,22,58,.75)'; ctx.fillRect(x - 6, y - 22, 168, 58);
        ctx.strokeStyle = '#ffe14d'; ctx.lineWidth = 2; ctx.beginPath();
        hist.forEach(function (v, i) { var px = x + i * (156 / o.histLen), py = y + 30 - v / o.peakRate * 28; if (i) ctx.lineTo(px, py); else ctx.moveTo(px, py); });
        ctx.stroke();
      }
    };
    return api;
  }

  return { id: 'director', needs: ['적 생성 콜백', '살아 있는 적 수', '게임 dt', '(선택) 긴장도'], liveParam: null, defaults: defaults, create: create };
})();
if (typeof module !== 'undefined') module.exports = FX_director;

/* 사용 예
 * var dir = FX_director.create({ spawn: function () { spawnEnemyAroundPlayer(); } });
 * frame: dir.trigger(recentDamage / 50); dir.update(g, enemies.length); dir.draw(ctx);
 */
