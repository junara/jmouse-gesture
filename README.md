# jMouse Gesture

[English](#english)

マウスジェスチャー(マウスの動き)でタブやページを操作するChrome拡張機能です。閲覧データを収集せず、外部と通信しません。使い方は https://jmouse-gesture.junara.dev/ にあります。

## 試す

1. zipを、消さない場所に展開します。
2. Chromeで `chrome://extensions` を開き、右上の「デベロッパー モード」をオンにします。
3. 「パッケージ化されていない拡張機能を読み込む」を押し、`extension` フォルダを選びます。
4. すでに開いているタブは、再読み込みすると使えます。

この方法で入れた場合、自動では更新されません。新しい版にするときは、同じ場所の `extension` フォルダを新しいものに置き換え、`chrome://extensions` で jMouse Gesture の再読み込みボタンを押し、開いているタブも再読み込みします。再読み込みしていないタブでは、右ボタンを押すか、文字、リンク、画像をドラッグしたときに、止まっていることが一度だけ画面に出ます。別の場所のフォルダを読み込むと、設定は最初の状態に戻ります。

ほかのマウスジェスチャー拡張機能を使っている場合は、先に無効にしてください。ツールバーのアイコンを押すと、今見ているサイトだけ止めるチェックと、設定を開くボタンが出ます。アイコンを右クリックして「オプション」を選んでも、設定が開きます。

画面の言語は、設定の「言語」で、日本語、英語、中国語(簡体字)、スペイン語、ドイツ語、フランス語、ポルトガル語(ブラジル)から選べます。最初の「自動」では、Chromeの優先言語(`chrome://settings/languages`)の一番上に合わせます。それがほかの言語か中国語の繁体字なら、英語になります。日本語と英語を除く5言語の訳はAIが作ったもので、その言語を母語とする人の確認は受けていません。拡張機能の一覧に出る説明文は、この設定では変わらず、Chromeの表示言語に合わせて、同じ7つの言語で出ます。

割り当ては、設定の一覧の左端のチェックを外すと、消さずに止められます。止めた割り当ては、割り当てていないときと同じ扱いになります。チェックを付けると、また使えます。

右ボタンのドラッグは、最初から44個の割り当てがすべて使えます。少ない数から始めるときは、設定の「基本の10個だけ使う」を押します。使うのは次の10個だけになり、一覧の上に並びます。ほかの割り当ては、チェックが外れて残ります。「初期設定の44個だけ使う」を押すと、最初の44個がすべて使えます。自分で足したり変えたりした割り当ては、どちらのボタンでも、チェックが外れて残ります。左ボタンのドラッグと、ホイールやボタンの組み合わせは変わりません。

| 方向 | 操作 |
|---|---|
| ← | 戻る |
| → | 進む |
| ↑ | 最上部へ |
| ↓ | 最下部へ |
| ↑↓ | 再読み込み |
| ↓→ | タブを閉じる |
| ↓← | 新しいタブ |
| ←↑ | 左のタブ |
| →↑ | 右のタブ |
| ←↓→ | URLをコピー |

設定の右ボタンのドラッグの一覧は、操作の名前、方向(「下、右」や「↓→」)、対象サイトの文字で探せます。「表示する割り当て」で、使っているものだけや、「タブ」「スクロール」など1種類の操作だけに絞り込めます。まだ割り当てていない操作も、名前で探すか操作の種類で絞り込むと表の下に出て、そこから方向を決めて追加できます。「ジェスチャーを追加」を押すと、操作と方向を選んで追加できます。割り当てを削除したとき、初期設定に戻したとき、使う割り当てをまとめて切り替えたとき、設定をファイルから読み込んだときは、「元に戻す」ボタンかCtrl+Z(MacではCmd+Z)で取り消せます。取り消せるのは最後の1回だけです。ほかの設定を変えるか、設定画面を閉じるか再読み込みすると、取り消せなくなります。文字の入力欄の中では、Ctrl+Zは、Chromeの機能で文字の入力を取り消します。

右ボタンを押したまま動かし、途中で0.5秒ほど止まると、そこから続けて描ける操作の一覧が出ます。設定の「表示と感度」で、出さないようにもできます。

タブやウィンドウをまとめて閉じる5つの操作(「左側のタブをすべて閉じる」「右側のタブをすべて閉じる」「他のタブを閉じる」「ウィンドウを閉じる」「全ウィンドウを閉じる」)では、描いている間、操作名が赤い背景になり、閉じるタブの数も出ます。やめるときは、「割り当てなし」と出るまで動かしてから離します。

「直前に見ていたタブ」は、同じウィンドウで直前に見ていたタブへ移る操作です。最初は割り当てていないので、使うときは設定で割り当てます。

「リンクとしてコピー」は、ページのタイトルとURLをまとめてコピーする操作です。書式を使える欄に貼るとリンクになり、文字だけの欄に貼ると、Markdownの `[タイトル](URL)` の形になります。最初は割り当てていないので、使うときは設定で割り当てます。

「タブをミュート・解除」は、今のタブの音を消したり戻したりする操作です。「音が出ているタブ」は、ほかのウィンドウも含めて、音が出ているほかのタブへ移る操作です。繰り返すと順に回り、ミュートしたタブは飛ばします。どちらも最初は割り当てていないので、使うときは設定で割り当てます。

「移動前の位置へ戻る」は、「最上部へ」や「最下部へ」で移動する前に見ていた位置へ戻る操作です。最初は割り当てていないので、使うときは設定で割り当てます。

「タブをグループに入れる・外す」は、今のタブを、左隣のタブのグループに入れる操作です。左隣のタブがグループに入っていなければ右隣のグループに入れ、どちらも入っていなければ新しいグループを作ります。今のタブがすでにグループに入っていれば、外します。最初は割り当てていないので、使うときは設定で割り当てます。

「動画を小窓で再生・戻す」は、ページの動画を、ほかのタブを見ている間も手前に出る小さな窓(ピクチャー イン ピクチャー)に出す操作です。元のタブでもう一度行うと、ページの中に戻ります。描き始めた所にある動画を優先し、なければ、再生中の動画、大きい動画の順に選びます。最初は割り当てていないので、使うときは設定で割り当てます。

「登録したページを開く」は、設定で決めたURLのページを、今のタブの右隣の新しいタブで開く操作です。最初は割り当てていません。設定で右ボタンのジェスチャーに割り当て、操作の下の欄にURLを入れます。割り当てを増やせば、ページごとに別の方向を使えます。開けるのは `http` と `https` のページだけで、`https://` などを書かなければ `https://` を補います。URLは設定と一緒にブラウザの中にだけ保存し、設定を書き出したファイルにも入ります。

「文字を出典つきでコピー」は、選択した文字を左ボタンでドラッグしたときの操作です。文字の下に、ページのタイトルとURLを付けてコピーします。最初は割り当てていないので、使うときは設定の「左ボタンのドラッグ」の「文字」で割り当てます。

## 権限

`permissions` は空です。全サイトでジェスチャーを受け取るため、「すべてのウェブサイトの読み取りと変更」の警告だけが表示されます。設定はブラウザ内のIndexedDBに保存します。データの扱いは https://jmouse-gesture.junara.dev/privacy/ にあります。

## 制限

- Chromeの内部ページ、Chromeウェブストア、PDFの表示の上では動きません。
- シークレットウィンドウの中では、拡張機能の詳細画面で許可したときだけ動きます。許可していない場合、「全ウィンドウを閉じる」でもシークレットウィンドウは残ります。
- MacとLinuxでは、右クリックメニューを出すには続けて2回右クリックします。押した瞬間にメニューが出る環境で、ジェスチャーと両立させるためです。1回だけ右クリックしたときは、そのことを最初の3回まで画面に出します。
- URL、タイトル、リンク、文字のコピーと、動画を小窓に出す操作は、ボタンを押してから5秒以内に離したときだけ働きます。Chromeが、操作から時間がたったコピーや小窓を止めるためです。
- Chrome 123以降が必要です。
- 「リンクとしてコピー」を文字だけの欄に貼ると、Markdownの書式と混ざらないように、タイトルの一部の記号の前に `\` が付き、URLのかっこは `%28` と `%29` になります。
- 続けて描ける操作の一覧は、画面に入る分(多くても24件)だけを出し、残りは数だけを示します。小さなウィンドウや枠の中では、一覧が出ないことがあります。
- 「全ウィンドウのタブを結合」では、タブグループに入っているタブは元のウィンドウに残ります。移すとグループが解除されるためです。
- 「直前に見ていたタブ」は、背面で開いてまだ見ていないタブを飛ばします。ただし、Chromeを起動し直す前や、この拡張機能を入れる前に開いたタブと、「全ウィンドウのタブを結合」で移したタブは、見たかどうかを区別できません。閉じたウィンドウを開き直すと、見た順番もわからなくなります。分割表示では、並んでいるもう片方のタブへは移りません。
- 「音が出ているタブ」は、通常のウィンドウとシークレットウィンドウの間では移りません。
- 「タブをグループに入れる・外す」で固定したタブをグループに入れると、固定が外れます。グループの名前と色は付けません。変えるには権限が要るためです。
- 「動画を小窓で再生・戻す」は、サイトが小窓を禁止している動画と、まだ読み込まれていない動画では使えません。枠の中の動画は、その枠の中から描き始めたときだけ小窓にできます。
- 「登録したページを開く」は、ホイールやボタンの組み合わせには割り当てられません。
- ページ全体でドラッグを受け取るサイトでは、左ボタンのドラッグ操作は動きません。ページ側の動作を優先します。
- リンクをウィンドウの左右の端までドラッグして少し止めると、Chromeが分割表示の案内を出します。そこで離すと、Chromeがリンクを分割表示で開き、左ボタンのドラッグ操作は動きません。
- パソコンやページの動きが一瞬止まると、途中の動きを読み取れないため、ジェスチャーを取り消します。取り消したことは画面に出ます。`http`のページでは起きやすくなります。止まる前とほぼ同じ場所に戻っていたときは、途中が抜けたことに気付けず、違う操作になることがあります。また、素早くドラッグしてすぐに離すと、Chromeがドラッグを取りやめ、何も起きないことがあります。
- 左ボタンのドラッグは、別のサイトを表示している枠との境をまたぐと、正しく動きません。Chromeが、またいだ先のページにドラッグを伝えないためです。またいだ先で離すと、操作は動きません(枠の外から中へドラッグしたときは、読み取れなかったことが画面に出ます)。いったんまたいでから戻って離すと、取り消します。枠のすぐ近くで止まってから動かしたときも、取り消すことがあります。またいでいた時間がごく短いと、気付けずに、描いた形と違う操作になることがあります。同じサイトの枠なら、またいでも動きます。右ボタンのジェスチャーは、どちらの枠でもまたげます。
- sandboxで隔離された枠など、一部の枠の中から始めたジェスチャーやドラッグと、その枠の中で離したドラッグは動きません。
- ページのスクリプトが中身を後から書き込んだ小窓(印刷用の画面など)では、動かないことがあります。
- ローカルファイル(`file://`)では、拡張機能の詳細画面で許可したときだけ動きます。

## 構成

| ファイル | 役割 |
|---|---|
| `extension/shared.js` | 操作の一覧、初期設定、設定の検証、方向の判定 |
| `extension/content.js` | ページ上のマウス操作の受け取りと表示 |
| `extension/background.js` | タブとウィンドウの操作、設定の保存 |
| `extension/options.*` | 設定画面 |
| `extension/popup.*` | アイコンを押すと出る画面 |
| `extension/options-text.js` | 設定画面の文章(7言語) |
| `extension/_locales/` | 拡張機能の一覧とツールバーに出る説明文(7言語) |

## ライセンス

MIT License。Copyright (c) 2026 junara。全文は https://github.com/junara/jmouse-gesture/blob/main/LICENSE にあります。

---

## English

jMouse Gesture is a Chrome extension that controls tabs and pages with mouse gestures. It does not collect browsing data and does not communicate with external servers. The user guide is at https://jmouse-gesture.junara.dev/en/.

### Try it

1. Extract the zip to a folder you will keep.
2. Open `chrome://extensions` in Chrome and turn on "Developer mode" at the top right.
3. Click "Load unpacked" and select the `extension` folder.
4. Reload any tabs that are already open to use it there.

When installed this way, the extension is not updated automatically. To update it, replace the `extension` folder in the same location with the new one, click the reload button for jMouse Gesture on `chrome://extensions`, and reload your open tabs. In a tab you have not reloaded, a message says once that the extension has stopped, when you press the right button or drag text, a link, or an image. If you load the folder from a different location, the settings return to their defaults.

If you use another mouse gesture extension, disable it first. Click the toolbar icon to get a checkbox that turns the extension off on the current site only, and a button that opens the settings. You can also right-click the icon and choose "Options" to open the settings.

You can choose the interface language under "Language" in the settings: Japanese, English, Simplified Chinese, Spanish, German, French, or Brazilian Portuguese. The initial "Automatic" follows the language at the top of Chrome's preferred languages (`chrome://settings/languages`). If that is another language or Traditional Chinese, the interface is in English. The translations other than Japanese and English were made by AI and have not been checked by native speakers. The description in the extension list does not follow this setting. It appears in the same seven languages, following Chrome's display language.

To stop using an assigned action without deleting it, clear the checkbox at the left of its row in the settings. It is then treated as if it were not assigned. Select the checkbox to use it again.

All 44 right-button gestures are on at first. To start with fewer, click "Use only the 10 basic gestures" in the settings. Only these 10 stay on, listed at the top; the others stay in the list with their checkbox cleared. "Use only the 44 default gestures" turns on all of the original 44. With either button, gestures you added or changed also stay in the list with their checkbox cleared. Left-button drags and the wheel and button combinations do not change.

| Direction | Action |
|---|---|
| ← | Back |
| → | Forward |
| ↑ | Go to top |
| ↓ | Go to bottom |
| ↑↓ | Reload |
| ↓→ | Close tab |
| ↓← | New tab |
| ←↑ | Tab to the left |
| →↑ | Tab to the right |
| ←↓→ | Copy URL |

In the settings, you can search the right-button drag list by action name, direction ("down, right" or "↓→"), or site. Actions that are not assigned yet also appear below the table when you search by name, and you can set a direction and add them there. After you delete an assigned action, switch between the sets of gestures, restore the defaults, or import settings from a file, you can undo it with the "Undo" button or Ctrl+Z (Cmd+Z on Mac). Only the last of these can be undone, and only until you change another setting, or close or reload the settings page. Inside a text field, Ctrl+Z is Chrome's own undo for typed text.

While dragging with the right button, pause for about half a second to see a list of the gestures you can continue with. You can turn this off under "Display and sensitivity" in the settings.

For the five actions that close many tabs or windows at once ("Close all tabs to the left", "Close all tabs to the right", "Close other tabs", "Close window", and "Close all windows"), the action name has a red background while you draw, and shows how many tabs will close. To cancel, keep moving until "Not assigned" appears, and then release.

"Previously viewed tab" switches to the tab you were viewing just before in the same window. It is not assigned at first; assign it in the settings to use it.

"Copy as a link" copies the page title and URL together. Pasting into a field that supports formatting gives a link, and pasting into a plain-text field gives Markdown, `[title](URL)`. It is not assigned at first; assign it in the settings to use it.

"Mute or unmute tab" turns the sound of the current tab off or back on. "Tab playing sound" switches to another tab that is playing sound, including tabs in other windows. Repeating it goes through those tabs in turn, skipping muted ones. Neither is assigned at first; assign them in the settings to use them.

"Return to the previous position" scrolls back to where you were before "Go to top" or "Go to bottom". It is not assigned at first; assign it in the settings to use it.

"Group or ungroup tab" adds the current tab to the group of the tab on its left. If that tab is not in a group, the group of the tab on its right is used, and if neither is in a group, a new group is made. If the current tab is already in a group, it is removed from it. It is not assigned at first; assign it in the settings to use it.

"Picture-in-picture on or off" shows a video on the page in a small window that stays in front while you view other tabs. Use it again in the original tab to put the video back in the page. It chooses the video where you started the gesture; if there is none there, a video that is playing, and then the largest one. It is not assigned at first; assign it in the settings to use it.

"Open a saved page" opens the page at a URL you set, in a new tab to the right of the current one. It is not assigned at first. Assign it to a right-button gesture in the settings, and enter the URL in the field below the action. Add more gestures to use a different direction for each page. Only `http` and `https` pages can be opened; if you leave out `https://`, it is added. The URL is saved only inside your browser with the other settings, and is included when you export the settings to a file.

"Copy the text with its source" is an action for dragging selected text with the left button. It copies the text with the page title and URL below it. It is not assigned at first; to use it, assign it under "Text" in "Left-button drag" in the settings.

### Permissions

`permissions` is empty. Because the extension receives gestures on all sites, Chrome shows only one warning: that it can read and change all your data on all websites. Settings are stored in IndexedDB inside your browser. See https://jmouse-gesture.junara.dev/privacy/ for how data is handled.

### Limitations

- It does not work on Chrome's internal pages, the Chrome Web Store, or PDFs shown in Chrome.
- In Incognito windows, it works only if you allow it on the extension's details page. If you have not, "Close all windows" leaves Incognito windows open.
- On Mac and Linux, right-click twice in a row to open the context menu. This lets gestures work in environments where the menu opens as soon as the button is pressed. When you right-click only once, a message says so, up to three times in total.
- Copying a URL, title, link, or text, and showing a video in picture-in-picture, work only if you release the button within 5 seconds of pressing it, because Chrome blocks them when too much time has passed since the user's action.
- Chrome 123 or later is required.
- When you paste the result of "Copy as a link" into a plain-text field, some symbols in the title have `\` in front of them and parentheses in the URL become `%28` and `%29`, so that they are not taken as Markdown formatting.
- The list of gestures you can continue with shows only what fits on the screen (24 at most), and gives just the number of the rest. In small windows and frames, the list may not appear.
- "Merge tabs from all windows" leaves tabs that are in a tab group in their original window, because moving them would ungroup them.
- "Previously viewed tab" skips tabs that were opened in the background and not viewed yet. However, it cannot tell whether you have viewed tabs that were opened before Chrome was restarted or before this extension was installed, or that were moved by "Merge tabs from all windows". If you reopen a closed window, the order in which you viewed its tabs is also lost. In split view, it does not switch to the other tab shown side by side.
- "Tab playing sound" does not move between regular windows and Incognito windows.
- "Group or ungroup tab" unpins a pinned tab when adding it to a group. It does not set the name or color of the group, because changing them needs a permission.
- "Picture-in-picture on or off" does not work for videos whose site forbids it, or videos that have not loaded yet. A video inside a frame can be used only when you start the gesture inside that frame.
- "Open a saved page" cannot be assigned to the wheel and button combinations.
- Left-button drags do not work on sites that accept drags over the whole page. The page's own behavior takes priority.
- If you drag a link to the left or right edge of the window and pause, Chrome shows a split view prompt. If you release there, Chrome opens the link in split view and the left-button drag action does not run.
- If the computer or page freezes for a moment, part of the movement cannot be read, so the gesture is canceled and a message is shown. This happens more easily on `http` pages. If the pointer has returned to almost the same place as before the freeze, the gap cannot be detected and a different action may run. Also, if you drag quickly and release right away, Chrome may drop the drag and nothing happens.
- Left-button drags do not work correctly when they cross the border of a frame showing another site, because Chrome does not pass the drag to the page on the other side. If you release on the other side, no action runs (when you drag from outside into the frame, a message says that the drag could not be followed). If you cross the border, come back, and then release, the drag is canceled. It may also be canceled if you pause very close to the frame before moving on. If the pointer was on the other side only for a very short time, this cannot be detected and an action that differs from the shape you drew may run. Drags across frames of the same site work. Right-button gestures work across both kinds of frames.
- Gestures and drags that start inside some frames, such as frames isolated with sandbox, do not work, and neither do drags released inside them.
- It may not work in small windows whose content is written afterwards by the page's script, such as print views.
- On local files (`file://`), it works only if you allow it on the extension's details page.

### Files

| File | Role |
|---|---|
| `extension/shared.js` | List of actions, default settings, settings validation, direction detection |
| `extension/content.js` | Receiving mouse input on pages and showing messages |
| `extension/background.js` | Tab and window actions, saving settings |
| `extension/options.*` | Settings page |
| `extension/popup.*` | Panel opened from the toolbar icon |
| `extension/options-text.js` | Text of the settings page (seven languages) |
| `extension/_locales/` | Description shown in the extension list and toolbar text (seven languages) |

### License

MIT License. Copyright (c) 2026 junara. The full text is at https://github.com/junara/jmouse-gesture/blob/main/LICENSE.
