/* FX_cancel — 공격 선입력·캔슬 창 (input queue & cancel window)
 * 설명: 공격 후반에 누른 다음 공격을 저장했다 이어 줌. 회피로 끊을 수 있는 구간도 지정
 * 호스트가 줄 것: 공격 상태 이름과 그 상태의 진행도(0~1) — 예: FX_anti의 phase(), 다음 공격 시작 함수, 실제 dt
 * 파라미터: 켜기/끄기 (LIVE 단위 'on')
 * 작업대 원본(scene-arena.js attack/step): 공격 중(idle이 아닐 때) 버튼을 누르면
 *   선입력 켬: queued = true ('선입력' 표시). follow 단계 진행도 > 0.5 이거나 rec 단계에 들어가면
 *     바로 다음 공격 시작(남은 후딜 생략).
 *   선입력 끔: 입력을 버리고 0.6초 동안 '입력 무시' 표시(대비용)
 * 차이: 작업대에는 회피 캔슬이 실제로 없음. 여기서는 dodgeWindow(상태별 진행도 구간)로
 *   canDodgeCancel()을 추가함. 기본값: swing 끝 이후(follow 0.3~, rec 전부)
 */
var FX_cancel = (function () {
  var defaults = {
    enabled: true, ignoreShow: 0.6,
    chainFrom: { follow: 0.5, rec: 0 },                // 이 상태에서 진행도가 이 값을 넘으면 선입력 실행
    dodgeWindow: { follow: [0.3, 1], rec: [0, 1] }     // 회피로 끊을 수 있는 구간
  };

  function create(opts) {
    var o = Object.assign({}, defaults, opts);
    var queued = false, ignoreT = 0;
    return {
      // 공격 버튼. busy: 지금 공격 중인지. 돌려주는 값: 'start' | 'queued' | 'ignored'
      trigger: function (busy) {
        if (!busy) return 'start';
        if (o.enabled) { queued = true; return 'queued'; }
        ignoreT = o.ignoreShow; return 'ignored';
      },
      // 매 프레임: phase(상태 이름), u(진행도). 다음 공격을 시작해야 하면 true
      update: function (dt, phase, u) {
        ignoreT -= dt || 0;
        if (!queued || phase == null) return false;
        var th = o.chainFrom[phase];
        if (th != null && (u == null ? 1 : u) > th) { queued = false; return true; }
        return false;
      },
      canDodgeCancel: function (phase, u) { var w = o.dodgeWindow[phase]; return !!w && u >= w[0] && u <= w[1]; },
      clear: function () { queued = false; },
      queued: function () { return queued; },
      // 표시용: '선입력' / '입력 무시'(투명도 포함)
      label: function () { return queued ? { text: '선입력', alpha: 1 } : ignoreT > 0 ? { text: '입력 무시', alpha: Math.min(1, ignoreT * 3) } : null; }
    };
  }

  return { id: 'cancel', needs: ['공격 상태·진행도', '다음 공격 시작 함수'], liveParam: null, defaults: defaults, create: create };
})();
if (typeof module !== 'undefined') module.exports = FX_cancel;

/* 사용 예 (FX_anti 상태 머신과 함께)
 * var buf = FX_cancel.create();
 * onAttackButton: if (buf.trigger(atk.phase() !== 'idle') === 'start') atk.trigger();
 * frame: atk.update(g); if (buf.update(dt, atk.phase(), followProgress)) atk.forceStart();
 */
