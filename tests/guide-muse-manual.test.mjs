import assert from 'node:assert/strict';
import test from 'node:test';
import {manualChapters as app} from '../src/ui/manual-content.js';
import {manualChapters as web} from '../web/help/content.mjs';
import {labels} from '../src/ui/ai-connect-text.js';

const copy={
  ko:{first:'채씨 프리셋에 연결해서 현재 상태를 확인해 줘. 지금은 도구 목록 1회와 status 2회만 확인하고 생성·변경은 하지 마세요. 앞으로 제가 직접 요청한 이미지 생성·편집에 필요한 Anlas는 별도 비용 승인 없이 사용해 주세요. 무료 조건·비용 상한·수량을 지키고 요청 밖의 작업은 하지 마세요.',muse:'뮤즈',create:/없으면 먼저 만/,reuse:/재사용/,direct:/직접 연결/,only:/필요할 때만/,
    request:'Chaessi Preset MCP를 살펴보고 제 환경에 맞게 연결해 주세요.',consent:['기존 설정','설치','외부 공개','추가 권한','비용','동의'],
    check:/도구 목록(?:\(tools\/list\))? 한 번과 status 두 번/,avoid:/프리셋 목록|코덱스|Codex/},
  en:{first:'Connect to Chaessi Preset and check its current status. For now, list the tools once and call status twice. Do not generate or change anything. For image generation or editing I explicitly request later, use the necessary Anlas without asking again about cost. Respect any free-only, spending and quantity limits. Do only what I request.',muse:'Muse',create:/create one/i,reuse:/reuse/i,direct:/connect directly/i,only:/only (if|when)/,
    request:'Please review Chaessi Preset MCP and connect it using a method that works in my environment.',consent:['settings','installation','public access','extra permissions','consent'],
    check:/tool list(?: \(tools\/list\))? once and status twice/,avoid:/preset list|list of presets|Codex/i},
  ja:{first:'Chaessi Preset に接続して、現在の状態を確認して。 今はツール一覧を1回取得し、status を2回呼び出すだけにして、生成や変更はしないでください。今後、私が明示的に依頼した画像生成・編集に必要な Anlas は、費用の再確認なしで使用してください。無料限定・予算上限・枚数の指定を守り、依頼の範囲を超えないでください。',muse:'ミューズ',create:/なければ先に作/,reuse:/再利用/,direct:/直接接続/,only:/必要な場合だけ/,
    request:'Chaessi Preset MCP を調べて、私の環境に合う方法で接続してください。',consent:['既存の設定','インストール','外部公開','権限追加','費用','同意'],
    check:/ツール一覧(?:（tools\/list）)?を1回、status を2回/,avoid:/プリセット一覧|Codex/},
};
for(const [lang,expected] of Object.entries(copy)){
  test('First-time Muse setup, direct connections and read-only verification in '+lang,()=>{
    const get=id=>{
      const chapter=app.find(c=>c.id===id);
      assert.deepEqual(chapter,web.find(c=>c.id===id));
      return chapter;
    };
    const local=get('ai-local'), remote=get('ai-remote');
    const t=labels(lang);
    assert.equal(local.request[lang],expected.first);
    const steps=local[lang][2];
    const muse=steps.find(step=>step.includes(t.askMuse));
    const other=steps.find(step=>step.includes(t.request));
    const guide=steps.slice(steps.indexOf(muse)).join(' ');
    const prompt=remote.request[lang].split('\n')[0];
    for(const text of [muse,prompt]){
      assert.ok(text.includes(expected.muse));
      assert.match(text,expected.create);
      assert.match(text,expected.reuse);
    }
    for(const text of [other,prompt]){
      assert.ok(text.includes(expected.request));
      assert.match(text,expected.direct);
      assert.match(text,expected.only);
    }
    for(const text of [guide,prompt]){
      assert.match(text,expected.check);
      if(lang==='en')assert.match(text,/costs|charges/);
      assert.doesNotMatch(text,expected.avoid);
      assert.doesNotMatch(text,/list_presets|library_list/);
      for(const term of expected.consent)assert.ok(text.includes(term),term);
    }
    assert.equal(prompt.match(/tools\/list/g)?.length,1);
    assert.ok(remote[lang][2].some(step=>step.includes(t.askMuse)&&expected.reuse.test(step)));
    for(const suffix of ['docs/MCP.'+lang+'.md','docs/MCP-Developer.'+lang+'.md','mcp/tools.json']){
      assert.ok(remote.request[lang].includes('/'+suffix));
    }
  });
}
