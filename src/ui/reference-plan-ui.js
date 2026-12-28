import { runAction } from '../actions/ui.js';
import { getLanguage } from './i18n.js';
import { getModelProfile, NOVELAI_V5_FULL_MODEL as full, NOVELAI_V5_CURATED_MODEL as curated } from '../state/model-profiles.js';
import { MAX_REFERENCES } from './reference-session.js';

const labels = {
  title:['참조 조합과 예상 비용','Reference combination and estimated cost','参照の組み合わせと予想コスト'],
  hint:['검토할 항목을 위에서 순서대로 선택하세요. 작업대 변경이나 계정 조회 없이 한 장 기준으로 계산합니다.',
    'Select entries above in the order you want. Estimate one image without changing your workspace or checking your account.',
    '上の項目を使用順に選択します。作業内容を変えず、アカウントを照会せずに1枚分を試算します。'],
  model:['모델','Model','モデル'], mode:['생성 방식','Mode','生成モード'],
  text:['텍스트로 생성','Text to Image','テキストから生成'], image:['이미지로 생성','Image to Image','画像から生成'],
  inpaint:['부분 수정','Inpaint','部分修正'], width:['너비','Width','幅'], height:['높이','Height','高さ'],
  steps:['스텝','Steps','ステップ'], strength:['이미지 변경 강도','Image strength','画像の変更強度'],
  opus:['Opus 가정','Opus assumption','Opus の想定'], unknown:['미확인','Unknown','未確認'],
  yes:['사용 가능','Available','利用可能'], no:['사용 불가','Unavailable','利用不可'],
  review:['비용 검토','Estimate cost','費用を試算'], active:['적용','Active','適用'], held:['보류','Held','保留'],
  disabled:['꺼짐','Disabled','無効'], base:['기본','Base','基本'], fee:['참조','References','参照'], total:['예상 합계','Estimated total','予想合計'],
  conditional:['Opus 사용 시 기본 비용이 면제될 수 있습니다.','Opus may cover the base cost.','Opus で基本料金が無料になる場合があります。'],
  limit:['최대 16장까지 선택하세요.','Select up to 16 cards.','16枚まで選択できます。'],
  changed:['목록을 새로고침하고 다시 선택하세요.','Refresh the list and select again.','一覧を更新して選び直してください。'],
  invalid:['해상도와 설정을 확인하세요.','Check the resolution and settings.','解像度と設定を確認してください。'],
  failure:['예상 비용을 확인하지 못했습니다.','Could not estimate cost.','予想コストを確認できませんでした。'],
};
const tr = key => labels[key][{ko:0,en:1,ja:2}[getLanguage()] ?? 1];

export function installReferencePlan(parent, run) {
  const panel = document.createElement('details');
  panel.className = 'reference-plan';
  panel.innerHTML = `<summary data-label="title"></summary>
    <p data-label="hint"></p>
    <fieldset>
      <label><span data-label="model"></span><select name="model">
        <option value="high">V5 Full High</option><option value="medium">V5 Full Medium</option><option value="curated">V5 Curated High</option>
      </select></label>
      <label><span data-label="mode"></span><select name="mode">
        <option value="text-to-image" data-label="text"></option><option value="image-to-image" data-label="image"></option><option value="inpaint" data-label="inpaint"></option>
      </select></label>
      <label><span data-label="width"></span><input type="number" name="width" min="64" step="64" required></label>
      <label><span data-label="height"></span><input type="number" name="height" min="64" step="64" required></label>
      <label><span data-label="steps"></span><input type="number" name="steps" min="1" max="50" required></label>
      <label><span data-label="strength"></span><input type="number" name="strength" min="0" max="1" step="any" value="0.7" required></label>
      <label><span data-label="opus"></span><select name="opus">
        <option value="" data-label="unknown"></option><option value="true" data-label="yes"></option><option value="false" data-label="no"></option>
      </select></label>
      <button type="button" data-label="review"></button>
    </fieldset>
    <div role="status" aria-live="polite"></div>`;
  parent.before(panel);
  const field = key => panel.querySelector('[name="' + key + '"]');
  const box = panel.querySelector('fieldset');
  const result = panel.querySelector('[role="status"]');
  const model = field('model'), mode = field('mode'), steps = field('steps');
  const button = panel.querySelector('button');
  const defaults = getModelProfile(full).defaults;
  field('width').value = defaults.width;
  field('height').value = defaults.height;
  steps.value = defaults.steps;
  let selection = [], previousSteps = steps.value;
  function update() {
    const medium = model.value === 'medium';
    if (medium !== steps.disabled) {
      if (medium) previousSteps = steps.value;
      steps.value = medium ? 14 : previousSteps;
      steps.disabled = medium;
    }
    mode.querySelector('[value="inpaint"]').disabled = model.value === 'curated';
    model.querySelector('[value="curated"]').disabled = mode.value === 'inpaint';
    field('strength').disabled = mode.value !== 'image-to-image';
    result.replaceChildren();
  }
  function translate() {
    for (const node of panel.querySelectorAll('[data-label]')) node.textContent = tr(node.dataset.label);
    update();
  }
  panel.addEventListener('input',update);
  panel.addEventListener('change',update);
  button.addEventListener('click',() => {
    const picks = selection;
    if (!picks.length || box.disabled) return;
    result.replaceChildren();
    if (picks.reduce((total,item) => total + item.count,0) > MAX_REFERENCES) {
      result.textContent = tr('limit');
      return;
    }
    for (const input of box.querySelectorAll('input')) if (!input.reportValidity()) return;
    const args = {
      items:picks.map(({id,version}) => ({id,version})),
      model:model.value === 'curated' ? curated : full, effort:model.value === 'medium' ? 'medium' : 'high',
      mode:mode.value, width:field('width').valueAsNumber, height:field('height').valueAsNumber, steps:steps.valueAsNumber,
    };
    if (!field('strength').disabled) args.strength = field('strength').valueAsNumber;
    if (field('opus').value) args.opus_available = field('opus').value === 'true';
    run(async () => {
      try {
        const plan = await runAction('plan_references',args);
        const {cost} = plan;
        const summary = document.createElement('strong');
        summary.textContent = `${tr('total')} ${cost.anlas} Anlas · ${tr('base')} ${cost.base_anlas} + ${tr('fee')} ${plan.reference_fee}`;
        const counts = document.createElement('p');
        counts.textContent = ['active','held','disabled'].map(key => tr(key) + ' ' + plan[key]).join(' · ');
        result.append(summary,counts);
        if (cost.kind === 'conditional') result.append(tr('conditional'));
        const list = document.createElement('ol');
        for (const card of plan.cards) {
          const item = document.createElement('li');
          const source = picks.find(pick => pick.id === card.id);
          item.textContent = `${source.name} #${card.index+1} · ${tr(card.active ? 'active' : card.enabled ? 'held' : 'disabled')}`;
          list.append(item);
        }
        result.append(list);
      } catch (error) {
        result.textContent = tr(['reference_changed','reference_not_found'].includes(error.type) ? 'changed' :
          ['invalid_arguments','invalid_reference_plan'].includes(error.type) ? 'invalid' : 'failure');
      }
    });
  });
  translate();
  return { translate, sync(picks,locked) {
    if (picks.length !== selection.length || picks.some((item,i) => item !== selection[i])) result.replaceChildren();
    selection = picks;
    button.disabled = !picks.length;
    box.disabled = locked;
  } };
}
