export const languages = ["uz", "ru", "en"] as const;
export type Lang = (typeof languages)[number];
export function language(value: unknown): Lang {
  return value === "ru" || value === "en" ? value : "uz";
}
export function copy(l: Lang) {
  const i = languages.indexOf(l);
  const t = (s: string) => s.split("|")[i];
  return {
    nav: t(
      "Asosiy,Xizmatlar,Arizalarim,Profil|Главная,Услуги,Заявки,Профиль|Home,Services,My requests,Profile",
    ).split(","),
    services: t(
      "Shaxsiy maslahat,Uyda o‘lchov,Dizayner bilan tanlov,Narxni aniqlash,Salonga tashrif|Личная консультация,Замер на дому,Подбор с дизайнером,Расчёт стоимости,Визит в салон|Personal consultation,Home measurement,Design consultation,Personal quote,Showroom visit",
    ).split(","),
    descriptions: [
      t(
        "Xonangizga mos mato, rang va parda uslubini birga tanlaymiz.|Подберём ткань, оттенок и фасон штор для вашей комнаты.|We’ll help you choose the fabric, colour and cut for your room.",
      ),
      t(
        "Mutaxassisimiz derazalarni o‘lchash uchun uyingizga keladi.|Наш специалист приедет к вам и снимет мерки.|A specialist will visit your home to measure your windows.",
      ),
      t(
        "Xona suratini yuboring. Dizaynerimiz mebel va yorug‘likka mos matolarni tavsiya qiladi.|Пришлите фото комнаты. Дизайнер подберёт ткани с учётом мебели и освещения.|Share a photo of your room. Our designer will suggest fabrics to complement your furniture and natural light.",
      ),
      t(
        "Tanlagan modelingiz uchun hisob-kitob tayyorlaymiz. O‘lchamlarni bilsangiz, yozib qoldiring.|Рассчитаем стоимость выбранной модели. Если знаете размеры, укажите их в заявке.|We’ll prepare a quote for your selection. Include approximate dimensions if you know them.",
      ),
      t(
        "Salonda matolarni yaqindan ko‘rib, ranglarini tabiiy yorug‘likda solishtiring.|Рассмотрите фактуру тканей и сравните оттенки при дневном свете в нашем салоне.|Visit the showroom to feel the fabrics and compare colours in daylight.",
      ),
    ],
    status: t(
      "Ariza qabul qilindi,Ko‘rib chiqilmoqda,Bog‘landik,Uchrashuv tasdiqlandi,Yakunlandi,Bekor qilindi|Заявка принята,На рассмотрении,Связались с вами,Встреча подтверждена,Завершена,Отменена|Request received,Under review,Contacted,Appointment confirmed,Completed,Cancelled",
    ).split(","),
    hello: t("Xush kelibsiz|Добро пожаловать|Welcome"),
    title: t("Pardalarni|Подберём шторы|Curtains tailored"),
    shortcuts: t(
      "Maslahat,O‘lchov,Dizayner,Narx so‘rash,Salon|Совет,Замер,Дизайнер,Стоимость,Салон|Consult,Measure,Designer,Get a quote,Showroom",
    ).split(","),
    emphasis: t("birga tanlaymiz|для вашего дома|to your home"),
    sharePrompt: t(
      "Maslahat olish uchun 10 daqiqa ichida o‘z raqamingizni yuboring. Ismingiz va raqamingiz salon menejerlariga beriladi.|Чтобы заказать консультацию, отправьте свой номер в течение 10 минут. Ваше имя и номер получат менеджеры салона.|Share your number within 10 minutes to request a consultation. The showroom team will receive your name and number.",
    ),
    share: t("Raqamimni yuborish|Отправить мой номер|Share my number"),
    greeting: t("Assalomu alaykum|Здравствуйте|Hello"),
    welcome: t(
      "Pardalarni birga tanlaymiz. Xonangiz suratini yuboring yoki o‘lchov uchun qulay vaqtni belgilang.\n\nQaysi xizmatdan boshlaymiz?|Давайте подберём шторы для вашего дома. Пришлите фото комнаты или выберите удобное время для замера.\n\nС чего начнём?|Let’s find curtains for your home. Share a photo of your room or suggest a time for a home measurement.\n\nWhere would you like to start?",
    ),
    chosen: t("Siz tanlagan model|Ваш выбор|Your selection"),
    open: t("Xizmatlarni ko‘rish|Посмотреть услуги|Explore services"),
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
      "Raqamni + va mamlakat kodi bilan kiriting.|Начните номер с + и кода страны.|Start with + and your country code.",
    ),
    language: t("Til|Язык|Language"),
    refresh: t("Yangilash|Обновить|Refresh"),
    reply: t("Mutaxassis javobi|Ответ специалиста|Specialist’s reply"),
    appointment: t("Uchrashuv vaqti|Время встречи|Appointment"),
    newRequest: t("Xizmat tanlash|Выбрать услугу|Choose a service"),
    active: t("So‘nggi ariza|Текущая заявка|In progress"),
    follow: t(
      "Kashmir Decor mutaxassisi tez orada siz bilan bog‘lanadi.|Специалист Kashmir Decor свяжется с вами в ближайшее время.|A Kashmir Decor specialist will contact you shortly.",
    ),
    call: t("Qo‘ng‘iroq qilish|Позвонить|Call the showroom"),
  };
}
