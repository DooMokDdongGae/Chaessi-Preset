// Korean and Japanese text for the Fixed background panel. English is the key.
const rows = `
Fixed background	배경 고정	背景固定
Lock this background	이 배경 고정	この背景を固定
Paint only where the character goes. Leave light sources and the surrounding scene unpainted so the character follows the background's color, layout and light.	캐릭터가 들어갈 자리만 칠하세요. 광원과 주변 배경은 칠하지 않아야 캐릭터가 배경의 색감·구도·빛을 따라갑니다.	キャラクターを置く場所だけを塗ってください。光源と周りの背景を塗らずに残すと、キャラクターが背景の色・構図・光に合わせて描かれます。
Background library	배경 보관함	背景ライブラリ
Background name	배경 이름	背景の名前
Save current source	지금 원본을 보관함에 저장	現在の元画像を保存
Character spots	캐릭터 자리	キャラクターの位置
Spot name	자리 이름	位置の名前
Save current mask as spot	지금 마스크를 자리로 저장	現在のマスクを位置として保存
Repeat	반복	繰り返し
Generate repeatedly	반복 생성	繰り返し生成
Stop after current image	이번 장까지만 생성	この画像の後に停止
Results on this background	이 배경의 결과	この背景の結果
Export all as pairs (ZIP)	모두 짝으로 내보내기 (ZIP)	すべてペアで書き出す (ZIP)
A pair ZIP holds the original background, the result, the result cut to the inpaint area, and the masks, all on the same canvas. Cut out the character and composite it in your own editor.	짝 ZIP에는 원본 배경, 결과, 인페인트 영역만 남긴 결과, 마스크가 모두 같은 캔버스 크기로 들어 있습니다. 누끼와 합성은 쓰시는 편집 프로그램에서 하세요.	ペアZIPには元の背景、結果、インペイント範囲だけを残した結果、マスクが同じキャンバスサイズで入っています。切り抜きと合成はお使いの編集ソフトで行ってください。
No character spot painted yet.	아직 캐릭터 자리를 칠하지 않았습니다.	キャラクターの位置はまだ塗られていません。
The spot covers {pct}% of the background. A very small spot may be too tight for a whole character.	칠한 자리가 배경의 {pct}%입니다. 너무 좁으면 캐릭터 전체가 들어가지 못할 수 있습니다.	塗った範囲は背景の{pct}%です。狭すぎるとキャラクター全体が収まらないことがあります。
The spot covers {pct}% of the background. Less of the original light and layout stays visible, so the character may not match the scene.	칠한 자리가 배경의 {pct}%입니다. 남는 원본의 빛·구도 정보가 줄어 캐릭터가 배경과 어울리지 않을 수 있습니다.	塗った範囲は背景の{pct}%です。元の光や構図の情報が減るため、キャラクターが背景になじまないことがあります。
The spot covers {pct}% of the background.	칠한 자리가 배경의 {pct}%입니다.	塗った範囲は背景の{pct}%です。
Stopping after the current image...	이번 장이 끝나면 멈춥니다...	この画像の後に停止します...
Locked: {name} ({width}×{height}). Inpaint Strength stays at 1.00.	고정됨: {name} ({width}×{height}). 인페인트 강도는 1.00으로 유지됩니다.	固定中: {name} ({width}×{height})。インペイント強度は1.00のままです。
Using library background: {name}. Turn on the lock to keep it fixed.	보관함 배경 사용 중: {name}. 고정하려면 고정을 켜세요.	ライブラリの背景を使用中: {name}。固定するには固定をオンにしてください。
The current source is not in the background library yet. Locking saves it first.	지금 원본은 아직 배경 보관함에 없습니다. 고정하면 먼저 저장합니다.	現在の元画像はまだ背景ライブラリにありません。固定すると先に保存します。
Choose a finished background image or pick one from the library.	완성된 배경 그림을 고르거나 보관함에서 선택하세요.	完成した背景画像を選ぶか、ライブラリから選んでください。
No saved backgrounds yet.	저장된 배경이 없습니다.	保存された背景はありません。
spots	자리	か所
Use	사용	使用
Save or pick a library background to keep character spots.	캐릭터 자리를 저장하려면 배경을 보관함에 저장하거나 보관함에서 고르세요.	キャラクターの位置を保存するには、背景をライブラリに保存するかライブラリから選んでください。
No saved spots. Paint where the character goes, then save it as a spot.	저장된 자리가 없습니다. 캐릭터가 들어갈 곳을 칠한 뒤 자리로 저장하세요.	保存された位置はありません。キャラクターを置く場所を塗ってから位置として保存してください。
Results generated on this background appear here.	이 배경에서 생성한 결과가 여기에 모입니다.	この背景で生成した結果がここに表示されます。
Export pair	짝 내보내기	ペアを書き出す
Showing the latest {shown} of {total}. History has the rest.	전체 {total}장 중 최근 {shown}장을 보여 줍니다. 나머지는 History에 있습니다.	全{total}枚のうち最新の{shown}枚を表示しています。残りは履歴にあります。
Choose a background image first.	먼저 배경 그림을 고르세요.	先に背景画像を選んでください。
Background	배경	背景
This background was already in the library: {name}	이미 보관함에 있는 배경입니다: {name}	この背景はすでにライブラリにあります: {name}
Saved to the background library.	배경 보관함에 저장했습니다.	背景ライブラリに保存しました。
This background is already in the library.	이미 보관함에 있는 배경입니다.	この背景はすでにライブラリにあります。
Paint where the character goes before saving a spot.	자리를 저장하기 전에 캐릭터가 들어갈 곳을 칠하세요.	位置を保存する前に、キャラクターを置く場所を塗ってください。
Spot {n}	자리 {n}	位置 {n}
Spot saved.	자리를 저장했습니다.	位置を保存しました。
The background and its saved spots are removed from the library. History results and their exported pairs keep their own copy.	보관함에서 배경과 저장한 자리를 지웁니다. History의 결과와 짝 내보내기에는 각자 사본이 남습니다.	ライブラリから背景と保存した位置を削除します。履歴の結果とペア書き出しにはそれぞれのコピーが残ります。
The saved spot is removed. The mask on the canvas stays as it is.	저장한 자리를 지웁니다. 화면의 마스크는 그대로 남습니다.	保存した位置を削除します。キャンバス上のマスクはそのまま残ります。
Lock a background in Inpaint before repeating.	반복하려면 인페인트에서 배경을 먼저 고정하세요.	繰り返す前にインペイントで背景を固定してください。
Paint where the character goes before generating.	생성하기 전에 캐릭터가 들어갈 곳을 칠하세요.	生成する前にキャラクターを置く場所を塗ってください。
Generate {n} images on the locked background, one after another?	고정한 배경에서 {n}장을 차례로 생성할까요?	固定した背景で{n}枚を順番に生成しますか?
Cost per image: {cost}	한 장당 비용: {cost}	1枚あたりのコスト: {cost}
The seed is fixed at {seed}, so every image may come out the same. Clear the seed for variations.	시드가 {seed}로 고정되어 있어 모두 같은 그림이 나올 수 있습니다. 다르게 뽑으려면 시드를 비우세요.	シードが{seed}に固定されているため、すべて同じ画像になる可能性があります。変化をつけるにはシードを空にしてください。
Each image uses a new random seed.	장마다 새 무작위 시드를 씁니다.	1枚ごとに新しいランダムシードを使います。
Generating {current} / {total}...	생성 중 {current} / {total}...	生成中 {current} / {total}...
Repeat stopped: an image was not generated. Check the status message.	반복을 멈췄습니다: 그림이 생성되지 않았습니다. 상태 메시지를 확인하세요.	繰り返しを停止しました: 画像が生成されませんでした。状態メッセージを確認してください。
{made} of {total} images generated on this background.	이 배경에서 {total}장 중 {made}장을 생성했습니다.	この背景で{total}枚中{made}枚を生成しました。
Pair export ready: {name}	짝 내보내기 준비됨: {name}	ペアの書き出し準備完了: {name}
The background is locked. Unlock it in Fixed background before changing the source image.	배경이 고정되어 있습니다. 원본을 바꾸려면 배경 고정에서 고정을 푸세요.	背景が固定されています。元画像を変えるには背景固定で固定を解除してください。
The saved spot does not match this image size.	저장한 자리의 크기가 이 그림과 다릅니다.	保存した位置のサイズがこの画像と一致しません。
Choose a source image first.	먼저 원본 그림을 고르세요.	先に元画像を選んでください。
Only Inpaint results that kept their source image can be exported as a pair.	원본 그림이 남아 있는 인페인트 결과만 짝으로 내보낼 수 있습니다.	元画像が残っているインペイント結果だけをペアで書き出せます。
Paint the character spot before saving it.	저장하기 전에 캐릭터 자리를 칠하세요.	保存する前にキャラクターの位置を塗ってください。
The spot mask size does not match the background.	자리 마스크 크기가 배경과 다릅니다.	位置マスクのサイズが背景と一致しません。
Choose at least one Inpaint result to export.	내보낼 인페인트 결과를 하나 이상 고르세요.	書き出すインペイント結果を1つ以上選んでください。
Background not found.	배경을 찾을 수 없습니다.	背景が見つかりません。
`.trim().split('\n');
export const backgroundLockMessages = Object.fromEntries(rows.map((row) => { const [en, ko, ja] = row.split('\t'); return [en, { en, ko, ja }]; }));
