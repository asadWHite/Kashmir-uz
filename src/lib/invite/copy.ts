export const inviteCopy = {
  uz: {
    create: "Shaxsiy poster yaratish",
    intro:
      "Kashmir Decor uchun o‘z shaxsiy reklama posteringizni yarating, do‘stlaringiz bilan ulashing va sizning tavsiyangiz orqali amalga oshirilgan har bir to‘langan xariddan 3% mukofot oling.",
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
      "Shaxsiy posteringiz tayyor. Uni hikoyangizga joylashtiring va shaxsiy havolangizni qo‘shing. Tavsiyangiz orqali amalga oshirilgan har bir to‘langan xariddan 3% mukofot olasiz.",
    tip: "Instagram uchun PNG faylni saqlang. Story oching va Link stikeriga havolangizni qo‘ying.",
    share: "Do‘stlarga ulashish",
    copy: "Havolani nusxalash",
    edit: "Ismni o‘zgartirish",
    back: "Orqaga",
    choose: "Chatni tanlang va posterni yuboring.",
    picker: "Chatni tanlash",
    who: "MEN,",
    endorse: "Kashmir Decor’ni tavsiya qilaman.",
    tag: "Uyingizga munosib nafislik.",
    products: "Pardalar · Jalyuzilar · Interyer",
  },
  ru: {
    create: "Создать личный постер",
    intro:
      "Создайте именной постер Kashmir Decor, поделитесь им с друзьями и получайте 3% от каждой оплаченной покупки по вашей рекомендации.",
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
      "Ваш постер готов. Опубликуйте его в истории и добавьте личную ссылку. Вы получаете 3% от каждой оплаченной покупки по вашей рекомендации.",
    tip: "Для Instagram сохраните PNG, откройте историю и добавьте свою ссылку через стикер «Ссылка».",
    share: "Поделиться с друзьями",
    copy: "Скопировать ссылку",
    edit: "Изменить имя",
    back: "Назад",
    choose: "Выберите чат и отправьте постер.",
    picker: "Выбрать чат",
    who: "Я,",
    endorse: "рекомендую Kashmir Decor.",
    tag: "Изящество для вашего дома.",
    products: "Шторы · Жалюзи · Интерьер",
  },
  en: {
    create: "Create a personal poster",
    intro:
      "Create your personal Kashmir Decor poster, share it with friends and earn 3% on every paid purchase made through your recommendation.",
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
      "Your personal poster is ready. Add it to your story with your personal link. Earn 3% on every paid purchase made through your recommendation.",
    tip: "For Instagram, save the PNG, create a story and add your link using the Link sticker.",
    share: "Share with friends",
    copy: "Copy link",
    edit: "Change name",
    back: "Back",
    choose: "Choose a chat and select the poster to send it.",
    picker: "Choose a chat",
    who: "I,",
    endorse: "recommend Kashmir Decor.",
    tag: "Elegance for your home.",
    products: "Curtains · Blinds · Interiors",
  },
};
export function posterName(input: unknown) {
  if (typeof input !== "string" || input.length > 180) return null;
  const n = input.normalize("NFC").trim().replace(/ +/g, " ");
  return [...n].length <= 60 && /^(?=.*\p{L})[\p{L}\p{M} '’‘ʻʼ.-]+$/u.test(n)
    ? n
    : null;
}
