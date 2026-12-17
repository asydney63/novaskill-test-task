/**
 * Задача №2 — Telegram-бот @iloyou### без сервера, на Google Apps Script.
 *
 * Бот получает email и дописывает его на лист «Задача 2» ЭТОЙ таблицы.
 *
 * Как запустить (подробно — в README.md, раздел «Вариант Б»):
 *   1. Откройте таблицу → Расширения → Apps Script. Удалите содержимое Code.gs и вставьте этот файл.
 *   2. ⚙ Настройки проекта → Свойства скрипта → добавьте:
 *        TELEGRAM_BOT_TOKEN = токен от @BotFather
 *        WEBHOOK_SECRET     = любая случайная строка (латиница/цифры), например 7Hk2pQ9xLm
 *        TIMEZONE           = например Asia/Makassar (необязательно, по умолчанию часовой пояс таблицы)
 *        DEDUPE             = false, если разрешить повторные email (необязательно, по умолчанию true)
 *   3. Нажать «Сохранить».
 *   4. Развернуть → Новое развёртывание → тип «Веб-приложение»:
 *        Запуск от имени: «Я»;  У кого есть доступ: «Все» (Anyone). Развернуть, разрешить доступ.
 *        Скопировать URL веб-приложения (заканчивается на /exec).
 *   5. Установить вебхук (один раз), открыв в браузере адрес — см. setWebhook() ниже
 *      или команду curl в README.
 */

var SHEET_NAME = 'Задача 2';
var HEADER = ['Дата/время', 'Email', 'Telegram ID', 'Username'];

// ---------------------------------------------------------------- Вебхук

/** Telegram присылает сюда обновления (POST). */
function doPost(e) {
  try {
    var props = PropertiesService.getScriptProperties();
    var secret = props.getProperty('WEBHOOK_SECRET');
    // Apps Script не даёт прочитать HTTP-заголовки запроса, поэтому секрет передаём
    // в URL вебхука: .../exec?secret=...
    if (secret && (!e || !e.parameter || e.parameter.secret !== secret)) {
      return text_('forbidden');
    }
    if (!e || !e.postData || !e.postData.contents) return text_('ok');

    var update = JSON.parse(e.postData.contents);
    var msg = update.message || update.edited_message;
    if (!msg) return text_('ok');

    var text = msg.text || msg.caption || '';
    var from = msg.from || {};
    var reply = handleText_(text, from);
    if (reply) sendMessage_(msg.chat.id, reply);
  } catch (err) {
    console.error(err);
  }
  // Всегда 200, иначе Telegram будет повторять доставку.
  return text_('ok');
}

/** Проверка, что веб-приложение развёрнуто: откройте URL /exec в браузере. */
function doGet() {
  return text_('iloyou bot webhook is running');
}

// ---------------------------------------------------------------- Логика

function handleText_(text, from) {
  text = String(text || '').trim();
  if (/^\/start\b/.test(text) || /^\/help\b/.test(text)) {
    return 'Привет! 👋\nПришлите мне email — и я сохраню его в Google Таблицу, на лист «Задача 2».\n' +
      'Например: ivan@example.com\n\n/list — сколько email уже сохранено';
  }

  var sheet = null;
  if (/^\/list\b/.test(text)) {
    sheet = getSheet_();
    return 'В листе «Задача 2» сохранено email: ' + listEmails_(sheet).length + '.';
  }

  var emails = extractEmails_(text);
  if (emails.length === 0) {
    return '🤔 Не нашёл email в сообщении. Пришлите адрес в формате name@example.com.';
  }

  var lock = LockService.getScriptLock();
  lock.waitLock(20000); // защита от одновременной записи
  try {
    var props = PropertiesService.getScriptProperties();
    var dedupe = String(props.getProperty('DEDUPE') || 'true').toLowerCase() !== 'false';
    sheet = getSheet_();
    var existing = {};
    if (dedupe) {
      listEmails_(sheet).forEach(function (x) { existing[String(x).trim().toLowerCase()] = true; });
    }
    var fresh = [], dups = [];
    emails.forEach(function (em) {
      if (existing[em.toLowerCase()]) dups.push(em); else fresh.push(em);
    });

    if (fresh.length) {
      var ts = nowIso_();
      var uid = from.id ? String(from.id) : '';
      var uname = from.username ? '@' + from.username : '';
      var rows = fresh.map(function (em) { return [ts, em, uid, uname]; });
      sheet.getRange(sheet.getLastRow() + 1, 1, rows.length, HEADER.length).setValues(rows);
    }

    var lines = [];
    if (fresh.length === 1) lines.push('✅ Email ' + fresh[0] + ' сохранён в лист «Задача 2».');
    else if (fresh.length > 1) lines.push('✅ Сохранено email: ' + fresh.length + ' (' + fresh.join(', ') + ') — лист «Задача 2».');
    if (dups.length === 1) lines.push('ℹ️ Email ' + dups[0] + ' уже был сохранён ранее.');
    else if (dups.length > 1) lines.push('ℹ️ Уже были сохранены ранее: ' + dups.join(', ') + '.');
    return lines.join('\n');
  } finally {
    lock.releaseLock();
  }
}

// В JavaScript \w — только ASCII, поэтому для поддержки кириллицы используем \p{L}/\p{N} с флагом u.
var LC = "(?:[\\p{L}\\p{N}]|[_!#$%&'*+\\/=?^\`{|}~-])";
var LOCAL = LC + "+(?:\\." + LC + "+)*";
var LABEL = "[\\p{L}\\p{N}](?:[\\p{L}\\p{N}_-]{0,61}[\\p{L}\\p{N}])?";
var DOMAIN = LABEL + "(?:\\." + LABEL + ")*\\.(?:\\p{L}{2,63}|xn--[A-Za-z0-9-]{2,59})";
var EMAIL_RE_SRC = "(^|[^\\p{L}\\p{N}._%+\\-])(" + LOCAL + ")@(" + DOMAIN + ")(?![\\p{L}\\p{N}_\\-]|\\.[\\p{L}\\p{N}])";

function extractEmails_(text) {
  if (!text) return [];
  text = String(text).replace(/\u00a0/g, ' ').replace(/\u200b/g, '');
  var re = new RegExp(EMAIL_RE_SRC, 'gu'); // u — чтобы \w/\W учитывали кириллицу
  var out = [], seen = {}, m;
  while ((m = re.exec(text)) !== null) {
    var local = m[2], domain = m[3];
    var email = local + '@' + domain.toLowerCase();
    if (email.length > 254 || local.length > 64) continue;
    var key = email.toLowerCase();
    if (seen[key]) continue;
    seen[key] = true;
    out.push(email);
    if (m[0].length === 0) re.lastIndex++;
  }
  return out;
}

// ---------------------------------------------------------------- Таблица

function getSheet_() {
  var ss = SpreadsheetApp.getActiveSpreadsheet();
  var sheet = ss.getSheetByName(SHEET_NAME);
  if (!sheet) sheet = ss.insertSheet(SHEET_NAME);
  if (sheet.getLastRow() === 0 || String(sheet.getRange(1, 1).getValue()).trim() === '') {
    sheet.getRange(1, 1, 1, HEADER.length).setValues([HEADER]).setFontWeight('bold');
  }
  return sheet;
}

function listEmails_(sheet) {
  var last = sheet.getLastRow();
  if (last < 2) return [];
  return sheet.getRange(2, 2, last - 1, 1).getValues()
    .map(function (r) { return String(r[0]); })
    .filter(function (v) { return v.trim() !== ''; });
}

function nowIso_() {
  var props = PropertiesService.getScriptProperties();
  var tz = props.getProperty('TIMEZONE') || SpreadsheetApp.getActiveSpreadsheet().getSpreadsheetTimeZone();
  var d = new Date();
  var base = Utilities.formatDate(d, tz, "yyyy-MM-dd'T'HH:mm:ss");
  var off = Utilities.formatDate(d, tz, 'Z'); // например +0800
  return base + off.slice(0, 3) + ':' + off.slice(3);
}

// ---------------------------------------------------------------- Telegram API

function sendMessage_(chatId, text) {
  var token = PropertiesService.getScriptProperties().getProperty('TELEGRAM_BOT_TOKEN');
  if (!token) throw new Error('TELEGRAM_BOT_TOKEN не задан в свойствах скрипта');
  UrlFetchApp.fetch('https://api.telegram.org/bot' + token + '/sendMessage', {
    method: 'post',
    contentType: 'application/json',
    payload: JSON.stringify({ chat_id: chatId, text: text }),
    muteHttpExceptions: true
  });
}

function text_(s) {
  return ContentService.createTextOutput(s).setMimeType(ContentService.MimeType.TEXT);
}

// ---------------------------------------------------------------- Настройка (запускать вручную из редактора)

/**
 * Установить вебхук. Перед запуском впишите URL веб-приложения ниже.
 * Выберите эту функцию в списке сверху и нажмите «Выполнить». Результат — в журнале (Ctrl+Enter).
 */
function setWebhook() {
  var WEB_APP_URL = 'ВСТАВЬТЕ_СЮДА_URL_ВИДА_https://script.google.com/macros/s/XXXX/exec';
  var props = PropertiesService.getScriptProperties();
  var token = props.getProperty('TELEGRAM_BOT_TOKEN');
  var secret = props.getProperty('WEBHOOK_SECRET');
  var url = WEB_APP_URL + (secret ? '?secret=' + encodeURIComponent(secret) : '');
  var resp = UrlFetchApp.fetch('https://api.telegram.org/bot' + token + '/setWebhook', {
    method: 'post',
    contentType: 'application/json',
    payload: JSON.stringify({ url: url, allowed_updates: ['message', 'edited_message'] }),
    muteHttpExceptions: true
  });
  console.log(resp.getContentText());
}

function getWebhookInfo() {
  var token = PropertiesService.getScriptProperties().getProperty('TELEGRAM_BOT_TOKEN');
  console.log(UrlFetchApp.fetch('https://api.telegram.org/bot' + token + '/getWebhookInfo').getContentText());
}

/** Отключить вебхук (нужно, если потом запускаете Python-бота через long polling). */
function deleteWebhook() {
  var token = PropertiesService.getScriptProperties().getProperty('TELEGRAM_BOT_TOKEN');
  console.log(UrlFetchApp.fetch('https://api.telegram.org/bot' + token + '/deleteWebhook').getContentText());
}

/** Локальная проверка регулярки в редакторе Apps Script: Выполнить → testExtract. */
function testExtract() {
  var cases = ['ivan@example.com', 'Мой email: Ivan.Petrov+tag@Mail.RU.', '<x@y.org>', 'user@@mail.com',
    '@username', 'почта: иван@почта.рф', 'a..b@c.com', 'a@b.com и c@d.org; a@B.COM'];
  cases.forEach(function (c) { console.log(JSON.stringify(c) + ' -> ' + JSON.stringify(extractEmails_(c))); });
}
