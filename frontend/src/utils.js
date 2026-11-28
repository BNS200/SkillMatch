// Заголовок запроса: в API (контракт №1) есть только description, поэтому
// первое предложение показываем как заголовок, остаток как «Описание».
export function splitDescription(text) {
  const t = (text || "").trim();
  const match = t.match(/^(.+?[.!?])(?:\s+([\s\S]*))?$/);
  if (match && match[1].length <= 120) {
    return { title: match[1].replace(/\.$/, ""), body: (match[2] || "").trim() };
  }
  if (t.length <= 80) return { title: t, body: "" };
  return { title: `${t.slice(0, 80).trimEnd()}…`, body: t };
}

// «2 ч. назад». Сервер может отдать время без часового пояса (SQLite), считаем его UTC.
export function timeAgo(iso) {
  if (!iso) return "";
  const hasZone = /[zZ]$|[+-]\d\d:?\d\d$/.test(iso);
  const date = new Date(hasZone ? iso : `${iso}Z`);
  const minutes = Math.max(0, Math.floor((Date.now() - date.getTime()) / 60000));
  if (minutes < 1) return "только что";
  if (minutes < 60) return `${minutes} мин. назад`;
  const hours = Math.floor(minutes / 60);
  if (hours < 24) return `${hours} ч. назад`;
  return `${Math.floor(hours / 24)} дн. назад`;
}

export function initials(name) {
  return (name || "?")
    .trim()
    .split(/\s+/)
    .slice(0, 2)
    .map((part) => part.charAt(0).toUpperCase())
    .join("");
}

const AVATAR_COLORS = ["#c7d2fe", "#fbcfe8", "#bbf7d0", "#fde68a", "#bae6fd", "#ddd6fe"];
export function avatarColor(name) {
  let hash = 0;
  for (const ch of name || "") hash = (hash * 31 + ch.charCodeAt(0)) % AVATAR_COLORS.length;
  return AVATAR_COLORS[hash];
}

// 1 отклик, 2 отклика, 5 откликов
export function pluralize(n, one, few, many) {
  const mod10 = n % 10;
  const mod100 = n % 100;
  if (mod10 === 1 && mod100 !== 11) return `${n} ${one}`;
  if (mod10 >= 2 && mod10 <= 4 && (mod100 < 12 || mod100 > 14)) return `${n} ${few}`;
  return `${n} ${many}`;
}
