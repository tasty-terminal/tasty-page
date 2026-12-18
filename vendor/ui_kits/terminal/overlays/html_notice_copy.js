// Tasty UI kit: copy of the three HTML notices, large file and limit, remote content, scripts (2026-12-15).
// Values for tasty lang/*.toml. Every value is the app's current one, unchanged. action_loading now stays on the card
// while the page loads instead of only in a tooltip, and body_remote shows while remote content is still blocked,
// whether or not its notice is up; the words of both keys already fit.

export const HTML_NOTICE_LANGS = ["en", "ko", "ja", "zh-Hans"];

export const HTML_NOTICE_COPY = {
  "banner.html_remote.title": {"en": "Remote content in this document is blocked", "ko": "이 문서의 원격 콘텐츠가 차단되었습니다", "ja": "このドキュメントのリモートコンテンツはブロックされています", "zh-Hans": "此文档中的远程内容已被阻止"},
  "banner.html_remote.body": {"en": "Stylesheets, images, fonts, frames and scripts from the network don't load, so the page may look incomplete. Allowing applies to this document only, until Tasty restarts.", "ko": "네트워크의 스타일시트, 이미지, 글꼴, 프레임, 스크립트를 불러오지 않아 페이지가 불완전하게 보일 수 있습니다. 허용은 Tasty를 다시 시작할 때까지 이 문서에만 적용됩니다.", "ja": "ネットワークのスタイルシート、画像、フォント、フレーム、スクリプトは読み込まれないため、ページが不完全に見える場合があります。許可はこのドキュメントだけに、Tasty を再起動するまで適用されます。", "zh-Hans": "来自网络的样式表、图像、字体、框架和脚本不会加载，页面可能显示不完整。允许设置仅适用于此文档，有效期至 Tasty 重启。"},
  "banner.html_remote.action": {"en": "Allow remote content", "ko": "원격 콘텐츠 허용", "ja": "リモートコンテンツを許可", "zh-Hans": "允许远程内容"},
  "banner.html_remote.reloading": {"en": "Reloading with remote content allowed", "ko": "원격 콘텐츠를 허용하고 다시 불러오는 중", "ja": "リモートコンテンツを許可して再読み込み中", "zh-Hans": "正在允许远程内容并重新加载"},
  "banner.html_remote.action_loading": {"en": "Available when loading finishes", "ko": "불러오기가 끝나면 사용할 수 있습니다", "ja": "読み込みが終わると使用できます", "zh-Hans": "加载完成后可用"},
  "banner.html_remote.marker_blocked": {"en": "Remote content blocked. Click for details.", "ko": "원격 콘텐츠가 차단되었습니다. 클릭하면 안내를 표시합니다.", "ja": "リモートコンテンツはブロックされています。クリックすると案内を表示します。", "zh-Hans": "远程内容已被阻止。点击查看详情。"},
  "banner.html_remote.marker_allowed": {"en": "Remote content allowed for this document until Tasty restarts", "ko": "Tasty를 다시 시작할 때까지 이 문서의 원격 콘텐츠가 허용됩니다", "ja": "Tasty を再起動するまで、このドキュメントのリモートコンテンツは許可されています", "zh-Hans": "此文档的远程内容已获准加载，有效期至 Tasty 重启"},
  "banner.html_remote.title_web": {"en": "Remote content on this page is blocked", "ko": "이 페이지의 원격 콘텐츠는 차단됩니다", "ja": "このページではリモートコンテンツはブロックされます", "zh-Hans": "此页面的远程内容已被阻止"},
  "banner.html_remote.body_web": {"en": "Stylesheets, images, fonts, frames and media from the network are blocked, so the page may look incomplete. Allowing applies only to this showing of the page; reloading blocks remote content again. Permission to run scripts is requested separately.", "ko": "네트워크의 스타일시트, 이미지, 글꼴, 프레임, 미디어를 불러오지 않아 페이지가 불완전하게 보일 수 있습니다. 허용은 이 페이지가 표시되는 이번 한 번에만 적용되며, 페이지를 다시 불러오면 원격 콘텐츠가 다시 차단됩니다. 스크립트 실행 허용 여부는 별도로 묻습니다.", "ja": "ネットワークのスタイルシート、画像、フォント、フレーム、メディアは読み込まれないため、ページが不完全に見える場合があります。許可は今回のページ表示中のみ適用され、ページを再読み込みするとリモートコンテンツは再びブロックされます。スクリプトの実行許可は別途確認します。", "zh-Hans": "来自网络的样式表、图像、字体、框架和媒体不会加载，页面可能显示不完整。允许设置仅在本次页面显示期间有效，重新加载页面后远程内容会再次被阻止。是否允许脚本运行会单独询问。"},
  "banner.html_remote.body_web_sandbox_off": {"en": "Stylesheets, images, fonts, frames, media and scripts from the network are blocked, so the page may look incomplete. Allowing applies only to this showing of the page; reloading blocks remote content again.", "ko": "네트워크의 스타일시트, 이미지, 글꼴, 프레임, 미디어, 스크립트를 불러오지 않아 페이지가 불완전하게 보일 수 있습니다. 허용은 이 페이지가 표시되는 이번 한 번에만 적용되며, 페이지를 다시 불러오면 원격 콘텐츠가 다시 차단됩니다.", "ja": "ネットワークのスタイルシート、画像、フォント、フレーム、メディア、スクリプトは読み込まれないため、ページが不完全に見える場合があります。許可は今回のページ表示中のみ適用され、ページを再読み込みするとリモートコンテンツは再びブロックされます。", "zh-Hans": "来自网络的样式表、图像、字体、框架、媒体和脚本不会加载，页面可能显示不完整。允许设置仅在本次页面显示期间有效，重新加载页面后远程内容会再次被阻止。"},
  "banner.html_remote.marker_allowed_web": {"en": "Remote content allowed for this showing of the page; reloading blocks it again", "ko": "이 페이지가 표시되는 이번 한 번만 원격 콘텐츠가 허용되며, 페이지를 다시 불러오면 다시 차단됩니다", "ja": "今回のページ表示中のみリモートコンテンツが許可され、ページを再読み込みすると再びブロックされます", "zh-Hans": "远程内容仅在本次页面显示期间获准加载，重新加载页面后会再次被阻止"},
  "banner.html_script.title": {"en": "Scripts in this document are blocked", "ko": "이 문서의 스크립트가 차단되었습니다", "ja": "このドキュメントのスクリプトはブロックされています", "zh-Hans": "此文档中的脚本已被阻止"},
  "banner.html_script.body": {"en": "Buttons and menus that need JavaScript may not respond. Allowing applies to this document only, until Tasty restarts.", "ko": "JavaScript가 필요한 버튼과 메뉴가 반응하지 않을 수 있습니다. 허용은 Tasty를 다시 시작할 때까지 이 문서에만 적용됩니다.", "ja": "JavaScript が必要なボタンやメニューが反応しない場合があります。許可はこのドキュメントだけに、Tasty を再起動するまで適用されます。", "zh-Hans": "需要 JavaScript 的按钮和菜单可能无响应。允许设置仅适用于此文档，有效期至 Tasty 重启。"},
  "banner.html_script.body_remote": {"en": "Buttons and menus that need JavaScript may not respond. Allowing applies to this document only, until Tasty restarts. Scripts inside it run; scripts from the network also need remote content allowed.", "ko": "JavaScript가 필요한 버튼과 메뉴가 반응하지 않을 수 있습니다. 허용은 Tasty를 다시 시작할 때까지 이 문서에만 적용됩니다. 문서 안의 스크립트는 실행되지만, 네트워크의 스크립트는 원격 콘텐츠도 허용해야 합니다.", "ja": "JavaScript が必要なボタンやメニューが反応しない場合があります。許可はこのドキュメントだけに、Tasty を再起動するまで適用されます。ドキュメント内のスクリプトは実行されますが、ネットワークのスクリプトにはリモートコンテンツの許可も必要です。", "zh-Hans": "需要 JavaScript 的按钮和菜单可能无响应。允许设置仅适用于此文档，有效期至 Tasty 重启。文档内的脚本可运行；来自网络的脚本还需要允许远程内容。"},
  "banner.html_script.action": {"en": "Allow for this document", "ko": "이 문서에서 허용", "ja": "このドキュメントで許可", "zh-Hans": "对此文档允许"},
  "banner.html_script.reloading": {"en": "Reloading with scripts allowed", "ko": "스크립트를 허용하고 다시 불러오는 중", "ja": "スクリプトを許可して再読み込み中", "zh-Hans": "正在允许脚本并重新加载"},
  "banner.html_script.action_loading": {"en": "Available when loading finishes", "ko": "불러오기가 끝나면 사용할 수 있습니다", "ja": "読み込みが終わると使用できます", "zh-Hans": "加载完成后可用"},
  "banner.html_script.marker_blocked": {"en": "Scripts blocked. Click to show the notice again.", "ko": "스크립트가 차단되었습니다. 클릭하면 안내를 다시 표시합니다.", "ja": "スクリプトはブロックされています。クリックすると案内を再表示します。", "zh-Hans": "脚本已被阻止。点击可再次显示通知。"},
  "banner.html_script.marker_allowed": {"en": "Scripts allowed for this document until Tasty restarts", "ko": "Tasty를 다시 시작할 때까지 이 문서의 스크립트가 허용됩니다", "ja": "Tasty を再起動するまで、このドキュメントのスクリプトは許可されています", "zh-Hans": "此文档的脚本已获准运行，有效期至 Tasty 重启"},
  "banner.html_script.title_web": {"en": "Scripts on this page are blocked", "ko": "이 페이지의 스크립트는 차단됩니다", "ja": "このページではスクリプトはブロックされます", "zh-Hans": "此页面禁止运行脚本"},
  "banner.html_script.body_web": {"en": "This page may use scripts; buttons and menus that need JavaScript may not respond. Allowing applies only to this showing of the page; reloading asks again.", "ko": "이 페이지는 스크립트를 사용할 수 있으며, JavaScript가 필요한 버튼과 메뉴가 반응하지 않을 수 있습니다. 허용은 이 페이지가 표시되는 이번 한 번에만 적용되며, 페이지를 다시 불러오면 허용 여부를 다시 묻습니다.", "ja": "このページはスクリプトを使用している可能性があり、JavaScript が必要なボタンやメニューが反応しない場合があります。許可は今回のページ表示中のみ適用され、ページを再読み込みすると許可を再度確認します。", "zh-Hans": "此页面可能使用脚本，需要 JavaScript 的按钮和菜单可能无响应。允许设置仅在本次页面显示期间有效，重新加载页面后会再次询问是否允许。"},
  "banner.html_script.action_web": {"en": "Allow scripts on this page", "ko": "이 페이지의 스크립트 허용", "ja": "このページのスクリプトを許可", "zh-Hans": "允许此页面运行脚本"},
  "banner.html_script.marker_allowed_web": {"en": "Scripts allowed for this showing of the page; reloading blocks them again", "ko": "이 페이지가 표시되는 이번 한 번만 스크립트가 허용되며, 페이지를 다시 불러오면 다시 차단됩니다", "ja": "今回のページ表示中のみスクリプトが許可され、ページを再読み込みすると再びブロックされます", "zh-Hans": "脚本仅在本次页面显示期间获准运行，重新加载页面后会再次被阻止"},
  "html_remote.size_title": {"en": "The remote wants to send a large file", "ko": "원격에서 큰 파일을 보내려고 합니다", "ja": "リモートから大きなファイルを受信しようとしています", "zh-Hans": "远程端要发送大文件"},
  "html_remote.allow": {"en": "Allow", "ko": "허용", "ja": "許可", "zh-Hans": "允许"},
  "html_remote.decline": {"en": "Decline", "ko": "거절", "ja": "拒否", "zh-Hans": "拒绝"},
  "html_remote.limit_title": {"en": "{} received from the remote. Continue?", "ko": "원격에서 {} 분량을 받았습니다. 계속 받을까요?", "ja": "リモートから{}を受信しました。続行しますか？", "zh-Hans": "已从远程接收 {}。是否继续？"},
  "html_remote.limit_body": {"en": "Automatic receiving pauses after 2 MB per document.", "ko": "문서당 2 MB를 받으면 자동 수신을 일시 중지합니다.", "ja": "文書ごとに2 MBを受信すると自動受信を一時停止します。", "zh-Hans": "每份文档接收 2 MB 后暂停自动接收。"},
  "html_remote.continue": {"en": "Continue", "ko": "계속", "ja": "続行", "zh-Hans": "继续"},
  "html_remote.stop": {"en": "Stop", "ko": "중지", "ja": "停止", "zh-Hans": "停止"},
  "html_remote.waiting": {"en": "+{} more waiting", "ko": "+{}개 대기 중", "ja": "+{}件待機中", "zh-Hans": "另有 +{} 个等待中"},
};

// hn(key, lang, arg): the value for key in lang, with {} replaced by arg when given.
export function hn(key, lang = "en", arg) {
  const e = HTML_NOTICE_COPY[key];
  const v = (e && (e[lang] || e.en)) || key;
  return arg === undefined ? v : v.replace("{}", String(arg));
}
