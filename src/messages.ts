// Los textos de la barra en los idiomas de Orca. TypeScript exige que cada idioma los tenga todos.
import { choose } from './locale.ts'

const en = {
  short: 'short',
  normal: 'normal',
  detailed: 'detailed',
  recapOn: 'Recap on, {level} level',
  recapOff: 'Recap off ({level} level when turned on)',
  clickOn: 'Click: change level. Double-click: turn off.',
  clickOff: 'Double-click: turn on. Claude will end its replies with a recap; this adds a small Claude Code plugin in {path}.',
  reopen: 'It applies to chats opened from now on.',
  nodeMissing: 'The recap needs Node.js 18 or later. Install it from nodejs.org, restart Orca and try again.',
  folderTaken: 'There is already something else in {path}. Move it and try again.'
}
type Messages = typeof en

const es: Messages = {
  short: 'breve',
  normal: 'normal',
  detailed: 'detallado',
  recapOn: 'Recap encendido, nivel {level}',
  recapOff: 'Recap apagado (nivel {level} al encenderlo)',
  clickOn: 'Clic: cambiar nivel. Doble clic: apagar.',
  clickOff: 'Doble clic: encender. Claude cerrará sus respuestas con un recap; esto agrega un pequeño plugin de Claude Code en {path}.',
  reopen: 'Rige en los chats que abras desde ahora.',
  nodeMissing: 'El recap necesita Node.js 18 o posterior. Instálalo desde nodejs.org, reinicia Orca e inténtalo otra vez.',
  folderTaken: 'Ya hay otra cosa en {path}. Muévela e inténtalo otra vez.'
}

const zh: Messages = {
  short: '简短',
  normal: '普通',
  detailed: '详细',
  recapOn: '回顾已开启，级别：{level}',
  recapOff: '回顾已关闭（开启后级别：{level}）',
  clickOn: '点击：切换级别。双击：关闭。',
  clickOff: '双击：开启。Claude 会在回复末尾附上回顾；这会在 {path} 添加一个小型 Claude Code 插件。',
  reopen: '对之后打开的聊天生效。',
  nodeMissing: '回顾需要 Node.js 18 或更高版本。请从 nodejs.org 安装，重启 Orca 后重试。',
  folderTaken: '{path} 中已有其他内容。请将其移走后重试。'
}

const zhHant: Messages = {
  short: '簡短',
  normal: '一般',
  detailed: '詳細',
  recapOn: '回顧已開啟，等級：{level}',
  recapOff: '回顧已關閉（開啟後等級：{level}）',
  clickOn: '點按：切換等級。點按兩下：關閉。',
  clickOff: '點按兩下：開啟。Claude 會在回覆末尾附上回顧；這會在 {path} 新增一個小型 Claude Code 外掛。',
  reopen: '對之後開啟的聊天生效。',
  nodeMissing: '回顧需要 Node.js 18 或更新版本。請從 nodejs.org 安裝，重新啟動 Orca 後再試一次。',
  folderTaken: '{path} 中已有其他內容。請將其移走後再試一次。'
}

const ja: Messages = {
  short: '短い',
  normal: '標準',
  detailed: '詳しい',
  recapOn: 'まとめ：オン（{level}）',
  recapOff: 'まとめ：オフ（オンにすると{level}）',
  clickOn: 'クリック：詳しさを変更。ダブルクリック：オフ。',
  clickOff: 'ダブルクリック：オン。Claude が返信の最後にまとめを付けます。{path} に小さな Claude Code プラグインが追加されます。',
  reopen: '今後開くチャットに適用されます。',
  nodeMissing: 'まとめには Node.js 18 以降が必要です。nodejs.org からインストールし、Orca を再起動してもう一度お試しください。',
  folderTaken: '{path} にはすでに別のものがあります。移動してからもう一度お試しください。'
}

const ko: Messages = {
  short: '짧게',
  normal: '보통',
  detailed: '자세히',
  recapOn: '요약 켜짐, 수준: {level}',
  recapOff: '요약 꺼짐 (켜면 수준: {level})',
  clickOn: '클릭: 수준 변경. 두 번 클릭: 끄기.',
  clickOff: '두 번 클릭: 켜기. Claude가 답변 끝에 요약을 붙입니다. {path}에 작은 Claude Code 플러그인이 추가됩니다.',
  reopen: '지금부터 여는 채팅에 적용됩니다.',
  nodeMissing: '요약에는 Node.js 18 이상이 필요합니다. nodejs.org에서 설치하고 Orca를 다시 시작한 후 다시 시도하세요.',
  folderTaken: '{path}에 이미 다른 항목이 있습니다. 옮긴 후 다시 시도하세요.'
}

const pt: Messages = {
  short: 'breve',
  normal: 'normal',
  detailed: 'detalhado',
  recapOn: 'Recap ligado, nível {level}',
  recapOff: 'Recap desligado (nível {level} ao ligar)',
  clickOn: 'Clique: mudar o nível. Clique duplo: desligar.',
  clickOff: 'Clique duplo: ligar. O Claude encerrará as respostas com um recap; isso adiciona um pequeno plugin do Claude Code em {path}.',
  reopen: 'Vale para os chats abertos a partir de agora.',
  nodeMissing: 'O recap precisa do Node.js 18 ou posterior. Instale-o em nodejs.org, reinicie o Orca e tente novamente.',
  folderTaken: 'Já existe outra coisa em {path}. Mova-a e tente novamente.'
}

const fr: Messages = {
  short: 'court',
  normal: 'normal',
  detailed: 'détaillé',
  recapOn: 'Récap activé, niveau {level}',
  recapOff: "Récap désactivé (niveau {level} à l'activation)",
  clickOn: 'Clic : changer de niveau. Double-clic : désactiver.',
  clickOff: 'Double-clic : activer. Claude finira ses réponses par un récap, grâce à un petit plugin Claude Code ajouté dans {path}.',
  reopen: "S'applique aux chats ouverts à partir de maintenant.",
  nodeMissing: 'Le récap a besoin de Node.js 18 ou version ultérieure. Installez-le depuis nodejs.org, redémarrez Orca et réessayez.',
  folderTaken: 'Il y a déjà autre chose dans {path}. Déplacez-le et réessayez.'
}

const de: Messages = {
  short: 'kurz',
  normal: 'normal',
  detailed: 'ausführlich',
  recapOn: 'Recap an, Stufe: {level}',
  recapOff: 'Recap aus (Stufe beim Einschalten: {level})',
  clickOn: 'Klick: Stufe ändern. Doppelklick: ausschalten.',
  clickOff: 'Doppelklick: einschalten. Claude beendet seine Antworten dann mit einem Recap; dafür wird ein kleines Claude-Code-Plugin in {path} angelegt.',
  reopen: 'Gilt für Chats, die du ab jetzt öffnest.',
  nodeMissing: 'Der Recap benötigt Node.js 18 oder neuer. Installiere es von nodejs.org, starte Orca neu und versuche es noch einmal.',
  folderTaken: 'In {path} liegt bereits etwas anderes. Verschiebe es und versuche es noch einmal.'
}

const ru: Messages = {
  short: 'кратко',
  normal: 'обычно',
  detailed: 'подробно',
  recapOn: 'Итог включён, уровень: {level}',
  recapOff: 'Итог выключен (уровень при включении: {level})',
  clickOn: 'Щелчок: сменить уровень. Двойной щелчок: выключить.',
  clickOff: 'Двойной щелчок: включить. Claude будет завершать ответы итогом; для этого в {path} добавляется небольшой плагин Claude Code.',
  reopen: 'Действует в чатах, открытых с этого момента.',
  nodeMissing: 'Для итога нужен Node.js 18 или новее. Установите его с nodejs.org, перезапустите Orca и попробуйте снова.',
  folderTaken: 'В {path} уже есть что-то другое. Переместите это и попробуйте снова.'
}

const tr: Messages = {
  short: 'kısa',
  normal: 'normal',
  detailed: 'ayrıntılı',
  recapOn: 'Özet açık, düzey: {level}',
  recapOff: 'Özet kapalı (açılınca düzey: {level})',
  clickOn: 'Tıkla: düzeyi değiştir. Çift tıkla: kapat.',
  clickOff: 'Çift tıkla: aç. Claude yanıtlarını bir özetle bitirir; bunun için {path} konumuna küçük bir Claude Code eklentisi eklenir.',
  reopen: 'Bundan sonra açılan sohbetlerde geçerlidir.',
  nodeMissing: "Özet için Node.js 18 veya üzeri gerekir. nodejs.org adresinden yükle, Orca'yı yeniden başlat ve tekrar dene.",
  folderTaken: '{path} konumunda zaten başka bir şey var. Onu taşı ve tekrar dene.'
}

export const LANGUAGES = { en, es, zh, 'zh-Hant': zhHant, ja, ko, pt, fr, de, ru, tr }

export const messagesFor = (locale: string): Messages => LANGUAGES[choose(locale, LANGUAGES)]
