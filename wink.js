// ウインク検出ロジック(カメラや画面に依存しない純粋なロジック)
// 左右の「目の閉じ度」(0=開いている, 1=閉じている) を毎フレーム渡すと、
// 片目だけを一定時間つぶったときに 'left' / 'right' を1回だけ返す。
// 両目のまばたきは無視する。

export class WinkDetector {
  constructor(opts = {}) {
    this.configure(opts);
    this.reset();
  }

  configure({ closeThreshold = 0.55, openThreshold = 0.3, holdMs = 300, cooldownMs = 1200 } = {}) {
    this.closeThreshold = closeThreshold; // これ以上 = 目を閉じている
    this.openThreshold = openThreshold;   // これ以下 = 目を開いている
    this.holdMs = holdMs;                 // 片目を閉じ続ける必要時間
    this.cooldownMs = cooldownMs;         // 発火後に次の発火を許さない時間
  }

  reset() {
    this.candidate = null;     // 'left' | 'right' | null
    this.candidateSince = 0;
    this.lastFireAt = -Infinity;
    this.armed = true;         // 発火後は一度両目が開くまで再発火しない
    this.progress = 0;         // 0..1 (UI用)
  }

  // t: ミリ秒の時刻, left/right: 目の閉じ度 (0..1)。
  // left/right は「ユーザーから見て左目/右目」に揃えて渡すこと。
  update(t, left, right) {
    const bothOpen = left <= this.openThreshold && right <= this.openThreshold;
    if (bothOpen) this.armed = true;

    let cand = null;
    if (left >= this.closeThreshold && right <= this.openThreshold) cand = 'left';
    else if (right >= this.closeThreshold && left <= this.openThreshold) cand = 'right';

    if (cand !== this.candidate) {
      this.candidate = cand;
      this.candidateSince = t;
    }

    if (!cand) {
      this.progress = 0;
      return null;
    }

    this.progress = Math.min(1, (t - this.candidateSince) / this.holdMs);

    if (
      this.armed &&
      t - this.candidateSince >= this.holdMs &&
      t - this.lastFireAt >= this.cooldownMs
    ) {
      this.lastFireAt = t;
      this.armed = false;
      this.progress = 0;
      return cand;
    }
    return null;
  }
}
