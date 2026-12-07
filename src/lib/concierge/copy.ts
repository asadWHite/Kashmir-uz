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
      "Shaxsiy maslahat,Uyda o‘lchov,Dizayner maslahati,Narx so‘rovi,Salonga tashrif|Консультация,Выезд на замер,Помощь дизайнера,Расчёт стоимости,Визит в салон|Personal consultation,Home measurement,Design consultation,Request a quote,Showroom visit",
    ).split(","),
    status: t(
      "Qabul qilindi,Ko‘rib chiqilmoqda,Bog‘lanildi,Uchrashuv belgilandi,Yakunlandi,Bekor qilindi|Получена,На рассмотрении,Связались,Встреча назначена,Завершена,Отменена|Submitted,Under review,Contacted,Appointment scheduled,Completed,Cancelled",
    ).split(","),
    hello: t("Salom|Здравствуйте|Hello"),
    title: t(
      "Go‘zal interyer suhbatdan boshlanadi.|Красивый интерьер начинается с беседы.|Exceptional interiors begin with a conversation.",
    ),
    open: t("Xizmatlarni ochish|Открыть услуги|Open services"),
    contact: t(
      "Mutaxassis bilan bog‘lanish|Связаться со специалистом|Contact a specialist",
    ),
    address: t("Manzil|Адрес|Address"),
    day: t("Qulay sana|Желаемая дата|Preferred date"),
    time: t("Qulay vaqt oralig‘i|Удобный интервал|Preferred time range"),
    name: t("Ism|Имя|Name"),
    phone: t(
      "Xalqaro telefon raqami|Телефон с кодом страны|International phone number",
    ),
    notes: t("Izoh va istaklar|Пожелания|Notes and preferences"),
    size: t("Taxminiy o‘lchamlar|Примерные размеры|Approximate dimensions"),
    photo: t("Xona rasmlari|Фото комнаты|Room photos"),
    optional: t("Ixtiyoriy|Необязательно|Optional"),
    review: t("Tekshirish|Проверить|Review"),
    send: t("Ariza yuborish|Отправить заявку|Submit request"),
    back: t("Orqaga|Назад|Back"),
    wait: t(
      "Tashrif vaqtini mutaxassis tasdiqlaydi.|Время визита подтвердит специалист.|A specialist will confirm your visit.",
    ),
    empty: t("Hali arizalar yo‘q|Заявок пока нет|No requests yet"),
    error: t(
      "Amal bajarilmadi. Ma’lumotlarni tekshirib, qayta urinib ko‘ring.|Проверьте данные и повторите попытку.|Check your details and try again.",
    ),
    login: t(
      "Ilovani Telegram orqali qayta oching.|Откройте приложение заново в Telegram.|Reopen this app in Telegram.",
    ),
    retry: t("Qayta urinish|Повторить|Retry"),
    map: t("Xaritada ochish|На карте|Directions"),
    sent: t("Arizangiz qabul qilindi|Заявка получена|Request received"),
    invalid: t(
      "Raqamni + va mamlakat kodi bilan kiriting.|Начните номер с + и кода страны.|Start with + and your country code.",
    ),
    language: t("Til|Язык|Language"),
    refresh: t("Yangilash|Обновить|Refresh"),
  };
}
