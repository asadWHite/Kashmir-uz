export const inviteCopy = {
  uz: {
    create: "Shaxsiy poster yaratish",
    intro:
      "Do‘stingizga posterni havolangiz bilan yuboring. U ilk bor shu havoladan kirsa, har bir tasdiqlangan xarididan 3% sizga beriladi.",
    name: "Posterdagi ism",
    lang: "Poster tili",
    send: "Posterni olish",
    busy: "Poster tayyorlanmoqda…",
    ok: "Poster botga yuborildi.",
    fail: "Poster tayyorlanmadi. Shaxsiy havolangiz orqali do‘stlaringizni taklif qilishingiz mumkin.",
    invalid:
      "Ismni 1–60 ta belgi bilan yozing. Harflar, bo‘sh joy, apostrof va chiziqcha ishlatish mumkin.",
    open: "Posterni Telegram botidagi tugma orqali oching.",
    ready:
      "Posteringiz tayyor. Do‘stingizga yuborsangiz, shaxsiy havolangiz ham birga boradi.",
    tip: "Instagram uchun rasmni saqlang va hikoyaga joylang. «Havola» stikeriga yuqoridagi manzilni qo‘shing.",
    share: "Do‘stlarga ulashish",
    copy: "Havolani nusxalash",
    edit: "Ismni o‘zgartirish",
    back: "Orqaga",
    choose: "Chatni tanlang va posterni yuboring.",
    picker: "Chatni tanlash",
    who: "TAVSIYA QILADI",
    endorse:
      "Parda tanlashda yordam kerakmi? Kashmir Decor mutaxassisi bilan maslahatlashish uchun havolani oching.",
    tag: "Maslahat olish",
    title: ["Uyga fayz", "beradigan", "pardalar"],
  },
  ru: {
    create: "Создать личный постер",
    intro:
      "Отправьте постер со ссылкой. Если друг впервые откроет бот по ней, вы получите 3% от каждой его подтверждённой покупки.",
    name: "Имя на постере",
    lang: "Язык постера",
    send: "Получить постер",
    busy: "Создаём постер…",
    ok: "Постер отправлен в бот.",
    fail: "Не удалось создать постер. Вы можете пригласить друзей по своей ссылке.",
    invalid:
      "Введите от 1 до 60 символов. Допустимы буквы, пробелы, апострофы и дефисы.",
    open: "Откройте форму из Telegram-бота.",
    ready:
      "Постер готов. Отправьте его другу, и ваша ссылка уйдёт вместе с ним.",
    tip: "Для Instagram сохраните постер и добавьте его в историю. Вставьте ссылку выше в стикер «Ссылка».",
    share: "Поделиться с друзьями",
    copy: "Скопировать ссылку",
    edit: "Изменить имя",
    back: "Назад",
    choose: "Выберите чат и отправьте постер.",
    picker: "Выбрать чат",
    who: "РЕКОМЕНДУЕТ",
    endorse:
      "Выбираете шторы? По ссылке можно обсудить ткани и замеры со специалистом Kashmir Decor.",
    tag: "Получить консультацию",
    title: ["Шторы,", "с которыми", "уютно"],
  },
  en: {
    create: "Create a personal poster",
    intro:
      "Share your poster with your link. When a friend first joins through it, you earn 3% on each confirmed purchase they make.",
    name: "Name on poster",
    lang: "Poster language",
    send: "Get my poster",
    busy: "Creating your poster…",
    ok: "Your poster was sent to the bot.",
    fail: "Your poster could not be created. You can still invite friends using your personal link.",
    invalid:
      "Use 1–60 characters. Letters, spaces, apostrophes and hyphens are supported.",
    open: "Open the form from the Telegram bot.",
    ready:
      "Your poster is ready. Share it with a friend to include your personal link.",
    tip: "For Instagram, save the poster to your phone, add it to your story and paste the link above into a Link sticker.",
    share: "Share with friends",
    copy: "Copy link",
    edit: "Change name",
    back: "Back",
    choose: "Choose a chat and select the poster to send it.",
    picker: "Choose a chat",
    who: "RECOMMENDED BY",
    endorse:
      "Choosing curtains? Follow the link to talk fabrics and measurements with Kashmir Decor.",
    tag: "Get advice",
    title: ["Curtains", "that feel", "like home"],
  },
};
export function posterName(input: unknown) {
  if (typeof input !== "string" || input.length > 180) return null;
  const n = input.normalize("NFC").trim().replace(/ +/g, " ");
  return [...n].length <= 60 && /^(?=.*\p{L})[\p{L}\p{M} '’‘ʻʼ.-]+$/u.test(n)
    ? n
    : null;
}
