import type { Locale } from "@/lib/i18n";

export function copy(locale: Locale) {
  const l = (uz: string, ru: string, en: string) => ({ uz, ru, en })[locale];
  return {
    eyebrow: l(
      "Premium pardalar va jalyuzilar",
      "Премиальные шторы и жалюзи",
      "Premium curtains and blinds",
    ),
    title: l("Har bir detalda", "Интерьер", "Elegance"),
    italic: l("nafislik", "в деталях", "in every detail"),
    text: l(
      "Uyingiz va ofisingiz uchun individual o‘lchamda parda va jalyuzilar.",
      "Индивидуальные решения для дома, офиса и коммерческих пространств.",
      "Made-to-measure curtains and blinds for homes, offices and commercial spaces.",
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
    choose: l("Maslahat olish", "Подобрать решение", "Book a consultation"),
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
    benefits: [
      l("17 yil tajriba", "17 лет опыта", "17 years of experience"),
      l("Premium matolar", "Премиальные ткани", "Premium fabrics"),
      l("Aniq o‘lchov", "Точный замер", "Made to measure"),
      l("Tikuv va montaj", "Пошив и монтаж", "Tailoring and fitting"),
      l("Sifat kafolati", "Гарантия качества", "Quality guarantee"),
    ],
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
      "Har bir burma va chokda o‘lchov aniqligi.",
      "Точность кроя в каждой складке и каждом шве.",
      "Care in every fold, precision in every seam.",
    ),
    consultation: l("Konsultatsiya", "Консультация", "Consultation"),
    ask: l("Maslahat", "Обсудим", "Let’s talk"),
    finish: l("olish", "детали", "details"),
    explain: l(
      "Xonangiz, o‘lchamlar va uslubingizga mos yechimni birga tanlaymiz.",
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
