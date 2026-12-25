import type { Lang } from "./copy";
export function orderCopy(lang: Lang) {
  const t=(uz:string,ru:string,en:string)=>lang==="ru"?ru:lang==="en"?en:uz;
  return {
    title:t("Buyurtmalarim","Мои заказы","My orders"),
    sections:t("Arizalar va buyurtmalar","Заявки и заказы","Requests and orders"),
    requestsTab:t("Arizalar","Заявки","Requests"),
    ordersTab:t("Buyurtmalar","Заказы","Orders"),
    loading:t("Buyurtmalar yuklanmoqda","Загрузка заказов","Loading orders"),
    emptyTitle:t("Hozircha buyurtmalar yo‘q","Пока нет заказов","No orders yet"),
    emptyText:t("Menejer buyurtmangizni tasdiqlagach, bu yerda tayyorlanish bosqichlari, to‘lovlar va o‘rnatish vaqti ko‘rinadi.","После подтверждения заказа менеджером здесь появятся этапы изготовления, оплата и дата монтажа.","Once your specialist confirms an order, its production stages, payment and installation date will appear here."),
    tracking:t("Jarayon","Этапы","Tracking"),
    details:t("Tafsilotlar","Детали","Details"),
    current:t("Joriy bosqich","Текущий этап","Current stage"),
    done:t("Yakunlandi","Выполнено","Completed"),
    waiting:t("Kutilmoqda","Ожидается","Pending"),
    updated:t("Yangilandi","Обновлено","Updated"),
    total:t("Umumiy qiymat","Стоимость","Total"),
    paid:t("To‘langan","Оплачено","Paid"),
    remaining:t("Qoldiq","Остаток","Balance"),
    installation:t("O‘rnatish vaqti","Монтаж","Installation"),
    unconfirmed:t("Tasdiqlanmagan","Не подтверждено","Not confirmed"),
    manager:t("Mutaxassis bilan bog‘lanish","Связаться со специалистом","Contact specialist"),
    follow:t("Buyurtmani kuzatish","Отследить заказ","Track order"),
    notice:t("Buyurtmangiz yangilandi","Ваш заказ обновлён","Your order has been updated"),
    stale:t("Yangilash imkoni bo‘lmadi","Не удалось обновить","Unable to refresh"),
    stages:[
      t("Tasdiqlandi","Подтверждён","Confirmed"),
      t("O‘lchov olindi","Замеры выполнены","Measured"),
      t("Material tayyor","Материалы готовы","Materials ready"),
      t("Tikilmoqda","В пошиве","In production"),
      t("O‘rnatishga tayyor","Готов к монтажу","Ready to install"),
      t("Yakunlandi","Завершён","Completed"),
      t("Bekor qilindi","Отменён","Cancelled")
    ],
  };
}
export type Order = {request:number; stage:number; total:string|null; paid:string; installation:string; public_note:string; updated:string; specialist:string|null; product?:{name:string;second?:{name:string}}|null; events:{id:number;stage:number;created:string;paid:string}[]};
