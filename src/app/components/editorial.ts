import type { Locale } from "@/lib/i18n";

export function copy(locale: Locale) {
  const l = (uz: string, ru: string, en: string) => ({ uz, ru, en })[locale];
  return {
    title: l("Har bir detalda", "Интерьер", "Elegance"),
    italic: l("nafislik", "в деталях", "in every detail"),
    text: l(
      "Buyurtma asosida pardalar va jalyuzilar",
      "Шторы и жалюзи на заказ",
      "Made-to-measure curtains and blinds",
    ),
    consult: l(
      "Maslahat olish",
      "Получить консультацию",
      "Book a consultation",
    ),
    project: l(
      "Loyihani muhokama qilish",
      "Обсудить проект",
      "Discuss a project",
    ),
    call: l("Qo‘ng‘iroq qilish", "Позвонить", "Call the salon"),
    telegram: l("Telegramda yozish", "Написать в Telegram", "Chat on Telegram"),
    experience: l(
      "17 yillik tajriba",
      "17 лет опыта",
      "17 years of experience",
    ),
    menu: l("Menyu", "Меню", "Menu"),
    close: l("Yopish", "Закрыть", "Close"),
    categories: l("Kolleksiyalar", "Коллекции", "Collections"),
    salon: l("Salon haqida", "О салоне", "Our studio"),
    curtains: l("Pardalar", "Шторы", "Curtains"),
    curtainText: l(
      "Yumshoq nur va shinam muhit.",
      "Уют, фактура и мягкий свет.",
      "Soft light and tactile comfort.",
    ),
    blindText: l(
      "Yorug‘likni aniq boshqaring.",
      "Точное управление светом.",
      "Precise control of daylight.",
    ),
    guarantee: l(
      "Mahsulot sifatiga kafolat beramiz.",
      "Мы гарантируем качество изделий.",
      "We guarantee the quality of our products.",
    ),
    all: l("Barchasini ko‘rish", "Все проекты", "All projects"),
    materials: l("Materiallar", "Материалы", "Materials"),
    fabric: l(
      "Xonaga qancha nur tushishini matoning zichligi va to‘qimasi belgilaydi.",
      "Плотность и переплетение нитей определяют, как ткань пропускает свет.",
      "The density and weave of a fabric shape the light in a room.",
    ),
    craft: l("Ustalik bilan", "Создано", "Crafted with"),
    precision: l("yaratilgan", "с мастерством", "precision"),
    detail: l(
      "Xonangizga mos mato tanlaymiz, o‘lchov olamiz, pardalarni tikamiz va o‘rnatamiz.",
      "Подбираем ткани, снимаем мерки, шьём и устанавливаем шторы.",
      "We help you choose the fabric, measure your windows, then sew and fit your curtains.",
    ),
    ask: l("Birga", "Обсудим", "Let’s talk"),
    finish: l("tanlaymiz", "детали", "details"),
    explain: l(
      "Xonangizdagi yorug‘lik va uslubga mos matoni tavsiya qilamiz.",
      "Подберём ткань и фасон с учётом света, размеров и стиля комнаты.",
      "We’ll help you choose a fabric and style to suit your space, light and measurements.",
    ),
    zoom: l("Yaqindan ko‘rish", "Увеличить", "Zoom in"),
    previous: l("Oldingi", "Назад", "Previous"),
    next: l("Keyingi", "Далее", "Next"),
    compare: l("Taqqoslash", "Сравнить", "Compare"),
    phone: l(
      "Telefon raqamini +998 va 9 ta raqam bilan kiriting.",
      "Введите +998 и 9 цифр номера.",
      "Enter +998 followed by nine digits.",
    ),
    required: l(
      "Maydonni to‘ldiring.",
      "Заполните поле.",
      "Complete this field.",
    ),
  };
}
