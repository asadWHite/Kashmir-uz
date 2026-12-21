export const languages = ["uz", "ru", "en"] as const;
export type Lang = (typeof languages)[number];
export function language(value: unknown): Lang {
  return value === "ru" || value === "en" ? value : "uz";
}
export function copy(l: Lang) {
  const i = languages.indexOf(l);
  const t = (s: string) => s.split("|")[i];
  return {
    curtains: t("Pardalar|Шторы|Curtains"),
    blinds: t("Jalyuzilar|Жалюзи|Blinds"),
    history: t("Arizalarim|Мои заявки|My requests"),
    saved: t("Saqlanganlar|Сохранённое|Saved"),
    settings: t("Sozlamalar|Настройки|Settings"),
    invites: t("Takliflarim|Мои приглашения|My invitations"),
    rewards: t("Sovg‘alar|Подарки|Rewards"),
    qr: t("QR kod|QR-код|QR code"),
    friends: t(
      "Do‘stlaringizni taklif qiling|Пригласите друзей|Invite friends",
    ),
    passHint: t(
      "Tavsiyangiz uchun 3% mukofot|3% за рекомендации|Earn 3% for referrals",
    ),
    sendLink: t("Ulashish|Поделиться|Share"),
    telegram: t("Telegram’da ulashish|Поделиться в Telegram|Share on Telegram"),
    connect: t("Aloqa|Связь|Contact"),
    copied: t("Nusxalandi|Скопировано|Copied"),
    save: t("Saqlash|Сохранить|Save"),
    remove: t("Olib tashlash|Убрать|Remove"),
    saveError: t(
      "Qurilmada saqlab bo‘lmadi|Не удалось сохранить на устройстве|Couldn’t save on this device",
    ),
    emptySaved: t(
      "Yoqtirgan modellaringizni yurakcha bilan belgilang. Ular shu qurilmada saqlanadi.|Нажмите на сердечко, чтобы сохранить модель на этом устройстве.|Tap the heart to save a design on this device.",
    ),
    none: t("Hozircha modellar yo‘q|Пока нет моделей|No designs available yet"),
    view: t("Ko‘rish|Открыть|View"),
    rooms: t("Interyerlar|Интерьеры|Interiors"),
    recent: t("Oxirgi ko‘rilganlar|Недавно смотрели|Recently viewed"),
    chooseTwo: t("2 ta modelni tanlang|Выберите две модели|Choose two designs"),
    chooseOne: t(
      "Ikkinchi modelni tanlang|Выберите вторую модель|Choose another design",
    ),
    compare: t("Solishtirish|Сравнить|Compare"),
    both: t(
      "Ikkalasining narxini so‘rash|Узнать цену обеих моделей|Get a quote for both",
    ),
    price: t("Narxini bilish|Узнать цену|Get a quote"),
    related: t("O‘xshash modellar|Похожие модели|Similar designs"),
    filter: t("Filtrlar|Фильтры|Filters"),
    clearFilters: t("Tozalash|Сбросить|Reset"),
    results: t("Ko‘rsatish|Показать|Show"),
    room: t("Xona|Комната|Room"),
    style: t("Uslub|Стиль|Style"),
    color: t("Rang|Цвет|Colour"),
    category: t("Turkum|Категория|Category"),
    fabric: t("Material|Материал|Material"),
    noMatch: t(
      "Mos model topilmadi|Нет подходящих моделей|No matching designs",
    ),
    searchModels: t("Model qidirish|Поиск модели|Find a design"),
    zoom: t("Kattalashtirish|Увеличить|Enlarge"),
    previousPhoto: t("Oldingi surat|Предыдущее фото|Previous photo"),
    nextPhoto: t("Keyingi surat|Следующее фото|Next photo"),
    photoError: t(
      "Galereya yuklanmadi|Галерея не загрузилась|Couldn’t load gallery",
    ),
    installed: t("Modellar interyerda|Модели в интерьере|Designs in rooms"),

    service: t("Xizmat turi|Услуга|Service"),
    submitting: t("Yuborilmoqda…|Отправляем…|Sending…"),
    appearance: t("Mavzu|Оформление|Appearance"),
    light: t("Yorug‘|Светлая|Light"),
    dark: t("To‘q|Тёмная|Dark"),
    themes: t(
      "Chinni,Kashemir,Espresso,Obsidian|Фарфор,Кашемир,Эспрессо,Обсидиан|Porcelain,Cashmere,Espresso,Obsidian",
    ).split(","),
    download: t("Yuklab olish|Скачать|Download"),
    toBot: t("Botga yuborish|Отправить в бот|Send to bot"),
    story: t(
      "Hikoya uchun havolani nusxalab, havola stikeriga qo‘shing.|Для истории скопируйте ссылку и добавьте её на стикер «Ссылка».|For Stories, copy the link and paste it into a link sticker.",
    ),
    downloadHint: t(
      "Fayl saqlanmasa, posterni botga yuboring va chatdan saqlang.|Если файл не скачался, отправьте постер в бот и сохраните его из чата.|If the download is blocked, send the poster to the bot and save it from the chat.",
    ),
    custom: t("Boshqa vaqt|Другое время|Other time"),
    all: t("Kolleksiyani ko‘rish|Вся коллекция|View collection"),
    nav: t(
      "Asosiy,Kolleksiya,Ariza,Profil|Главная,Коллекция,Заявка,Профиль|Home,Collection,Request,Profile",
    ).split(","),
    services: t(
      "Shaxsiy maslahat,Uyda o‘lchov,Dizayner bilan tanlov,Narxni aniqlash,Salonga tashrif|Личная консультация,Замер на дому,Подбор с дизайнером,Расчёт стоимости,Визит в салон|Personal consultation,Home measurement,Design consultation,Personal quote,Showroom visit",
    ).split(","),
    descriptions: [
      t(
        "Mato va rang tanlashda yordam|Помощь с выбором ткани и цвета|Help choosing fabrics and colours",
      ),
      t(
        "Derazalarni mutaxassis o‘lchaydi|Специалист измерит ваши окна|A specialist measures your windows",
      ),
      t(
        "Xonangizga mos parda tanlash|Подбор штор для вашего интерьера|Curtains to suit your room",
      ),
      t(
        "Tanlangan model uchun narx|Стоимость выбранной модели|A quote for your chosen model",
      ),
      t(
        "Matolarni salonda ko‘rish|Посмотреть ткани в салоне|See the fabrics in person",
      ),
    ],
    status: t(
      "Ariza qabul qilindi,Ko‘rib chiqilmoqda,Bog‘landik,Uchrashuv tasdiqlandi,Yakunlandi,Bekor qilindi|Заявка принята,На рассмотрении,Связались с вами,Встреча подтверждена,Завершена,Отменена|Request received,Under review,Contacted,Appointment confirmed,Completed,Cancelled",
    ).split(","),
    hello: t("Xush kelibsiz|Добро пожаловать|Welcome"),
    introTitle: t("Parda yoki jalyuzi?|Шторы или жалюзи?|Curtains or blinds?"),
    introBrowse: t(
      "Kolleksiyani ko‘ring. Yoqtirgan modellaringizni yurakcha bilan saqlang.|Посмотрите коллекцию. Нажмите на сердечко, чтобы сохранить понравившиеся модели.|Explore the collection. Tap the heart to save your favourites.",
    ),
    introAdvice: t(
      "Qaysi rang mos tushadi?|Какой оттенок выбрать?|Which colour works best?",
    ),
    introMeasure: t(
      "O‘lchovni bizga topshiring.|Доверьте замер нам.|Leave the measuring to us.",
    ),
    introVisit: t(
      "«Uyda o‘lchov»ni tanlang. Mutaxassisimiz siz bilan qulay vaqtni kelishib oladi.|Выберите «Замер на дому». Специалист свяжется с вами и согласует удобное время.|Choose “Measure” and we’ll contact you to arrange a home visit at a convenient time.",
    ),
    introLanguage: t("Tilni tanlang|Выберите язык|Choose your language"),
    exit: t("Chiqish|Выйти|Exit"),
    introSkip: t("O‘tkazib yuborish|Пропустить|Skip"),
    introNext: t("Keyingi|Далее|Next"),
    introStart: t("Boshlash|Начать|Get started"),
    introHint: t(
      "Arizaga xonangiz suratini qo‘shsangiz, unga mos model va rangni tavsiya qilamiz.|Приложите к заявке фото комнаты, и мы подскажем, какая модель и цвет подойдут.|Add a room photo to your request and we’ll suggest a style and colour to match.",
    ),
    title: t("Pardalarni|Подберём шторы|Curtains tailored"),
    shortcuts: t(
      "Maslahat,Uyda o‘lchov,Dizayner,Narx so‘rash,Salon|Консультация,Замер на дому,Дизайнер,Стоимость,Салон|Consultation,Measure,Designer,Get a quote,Showroom",
    ).split(","),
    emphasis: t("birga tanlaymiz|для вашего дома|to your home"),
    sharePrompt: t(
      "Maslahat olish uchun 10 daqiqa ichida o‘z raqamingizni yuboring. Ismingiz va raqamingiz salon menejerlariga beriladi.|Чтобы заказать консультацию, отправьте свой номер в течение 10 минут. Ваше имя и номер получат менеджеры салона.|Share your number within 10 minutes to request a consultation. The showroom team will receive your name and number.",
    ),
    share: t("Raqamimni yuborish|Отправить мой номер|Share my number"),
    signature: t(
      "Pardalar  ·  Jalyuzilar  ·  Interyer|Шторы  ·  Жалюзи  ·  Интерьер|Curtains  ·  Blinds  ·  Interiors",
    ),
    welcome: t(
      "Parda va jalyuzilarni ko‘ring, yoqqan modellarni saqlang yoki o‘lchov uchun uyga mutaxassis chaqiring.|Посмотрите шторы и жалюзи, сохраните понравившиеся модели или вызовите специалиста на замер.|Browse curtains and blinds, save your favourites or book a home measurement.",
    ),
    chosen: t("Siz tanlagan model|Ваш выбор|Your selection"),
    open: t(
      "Kashmir Concierge’ni ochish|Открыть Kashmir Concierge|Open Kashmir Concierge",
    ),
    consult: t("Maslahat olish|Получить консультацию|Book a consultation"),
    quote: t("Narxini so‘rash|Узнать стоимость|Request a quote"),
    contact: t("Mutaxassisga yozish|Написать специалисту|Message a specialist"),
    showroom: t(
      "Kashmir Decor saloni|Салон Kashmir Decor|Kashmir Decor showroom",
    ),
    address: t("Manzil|Адрес|Address"),
    day: t("Qulay sana|Удобная дата|Preferred date"),
    time: t("Qulay vaqt|Удобное время|Preferred time"),
    name: t("Ismingiz|Ваше имя|Your name"),
    phone: t("Telefon raqamingiz|Ваш телефон|Phone number"),
    notes: t("Istaklaringiz|Ваши пожелания|Your preferences"),
    size: t("Taxminiy o‘lchamlar|Примерные размеры|Approximate dimensions"),
    photo: t("Xona suratlari|Фото комнаты|Room photos"),
    optional: t(
      "Izoh yoki surat qo‘shish|Добавить пожелания или фото|Add notes or photos",
    ),
    extra: t(
      "O‘lcham, izoh yoki surat qo‘shish|Добавить размеры, пожелания или фото|Add dimensions, notes or photos",
    ),
    review: t("Ma’lumotlarni tekshirish|Проверить данные|Review details"),
    send: t("Arizani yuborish|Отправить заявку|Submit request"),
    back: t("Tahrirlash|Изменить|Edit"),
    close: t("Yopish|Закрыть|Close"),
    wait: t(
      "Tashrif vaqtini siz bilan kelishib olamiz.|Мы свяжемся с вами, чтобы согласовать время визита.|We’ll contact you to agree on a visit time.",
    ),
    empty: t("Hali ariza yubormagansiz|Пока нет заявок|No requests yet"),
    historyHint: t(
      "Bu yerda arizalaringiz, mutaxassis javobi va uchrashuv vaqti ko‘rinadi.|Здесь появятся ваши заявки, ответы специалиста и время встреч.|Your requests, specialist replies and appointments will appear here.",
    ),
    error: t(
      "Ma’lumotlarni yuklab bo‘lmadi. Qayta urinib ko‘ring.|Не удалось загрузить данные. Попробуйте ещё раз.|We couldn’t load your details. Please try again.",
    ),
    sendError: t(
      "Ariza yuborilganini tasdiqlay olmadik. Ma’lumotlarni tekshirib, qayta urinib ko‘ring.|Не удалось подтвердить отправку. Проверьте данные и повторите попытку.|We couldn’t confirm your request. Check your details and try again.",
    ),
    login: t(
      "Davom etish uchun Kashmir Concierge’ni Telegram’da oching.|Откройте Kashmir Concierge в Telegram, чтобы продолжить.|Open Kashmir Concierge in Telegram to continue.",
    ),
    retry: t("Qayta urinish|Повторить|Try again"),
    map: t("Yo‘lni ko‘rish|Построить маршрут|Get directions"),
    sent: t(
      "Arizangiz qabul qilindi.|Ваша заявка принята.|Your request has been received.",
    ),
    invalid: t(
      "9 xonali raqamni yoki + bilan xalqaro raqamni kiriting.|Введите 9 цифр или международный номер с +.|Enter 9 local digits or an international number starting with +.",
    ),
    language: t("Til|Язык|Language"),
    refresh: t("Yangilash|Обновить|Refresh"),
    reply: t("Mutaxassis javobi|Ответ специалиста|Specialist’s reply"),
    appointment: t("Uchrashuv vaqti|Время встречи|Appointment"),
    newRequest: t("Yangi ariza|Новая заявка|New request"),
    active: t("So‘nggi ariza|Текущая заявка|In progress"),
    follow: t(
      "Kashmir Decor mutaxassisi tez orada siz bilan bog‘lanadi.|Специалист Kashmir Decor свяжется с вами в ближайшее время.|A Kashmir Decor specialist will contact you shortly.",
    ),
    call: t("Qo‘ng‘iroq qilish|Позвонить|Call the showroom"),
  };
}
