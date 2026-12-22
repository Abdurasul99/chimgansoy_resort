import { describe, expect, it } from "vitest";
import type { Category, Dish, RestaurantSettings } from "@/lib/restaurant/model";
import { DEFAULT_SETTINGS } from "@/lib/restaurant/rules";
import { findDishes, mealsLine, menuSections, restaurantAnswer } from "@/lib/restaurant-brief";

/*
 * Ресторан «Сазанчик» в ответах консьержа (владелец, 08.12.2026): «обучи по
 * ресторану и меню», «если спросят, завтрак включён или обед, ужин — должен
 * правильный ответ». Меню — как его отдаёт база страницы /restaurant.
 */

const L = (ru: string, uz = "", en = "") => ({ ru, uz, en });
let id = 0;
const cat = (title: ReturnType<typeof L>): Category => ({ id: ++id, title, sort: id, visible: true });
const dish = (c: Category, title: ReturnType<typeof L>, price: number, extra: Partial<Dish> = {}): Dish => ({
  id: ++id,
  categoryId: c.id,
  title,
  description: L(""),
  portion: "",
  price,
  image: "",
  availability: "available",
  state: "published",
  sort: id,
  ...extra,
});

const soups = cat(L("Супы", "Sho'rvalar", "Soups"));
const grill = cat(L("Шашлык", "Shashlik", "Shashlik"));
const order = cat(L("Блюда на заказ", "Buyurtma bo'yicha taomlar", "Made to order"));
const menu = {
  categories: [soups, grill, order],
  dishes: [
    dish(soups, L("Лагман", "Lag'mon", "Lagman"), 65_000, { portion: "400 г" }),
    dish(soups, L("Шурпа", "Sho'rva", "Shurpa"), 60_000, { availability: "unavailable" }),
    dish(soups, L("Суп дня", "Kun sho'rvasi", "Soup of the day"), 0),
    dish(grill, L("Шашлык из баранины", "Qo'y go'shtidan shashlik", "Lamb shashlik"), 45_000, { portion: "1 шт." }),
    dish(grill, L("Люля-кебаб", "Lyulya-kabob", "Lula kebab"), 40_000),
    dish(order, L("Праздничный плов", "Bayram oshi", "Festive plov"), 500_000, { portion: "1 кг", availability: "preorder" }),
  ],
};
const open: RestaurantSettings = { ...DEFAULT_SETTINGS, state: "open", hoursOpen: "09:00", hoursClose: "23:00" };

describe("что из еды входит в проживание", () => {
  it("только завтрак; обед и ужин — нет, кроме новогоднего пакета", () => {
    const m = mealsLine();
    expect(m).toMatch(/ТОЛЬКО завтрак — шведский стол, ежедневно 08:00–11:00/);
    expect(m).toMatch(/Обед и ужин НЕ включены/);
    expect(m).toMatch(/новогодний пакет: в него входят гала-ужин 31\.12/);
  });

  it("правило — в каждом ответе про ресторан", () => {
    expect(restaurantAnswer(open, menu, "", "ru")).toMatch(/Обед и ужин НЕ включены/);
  });
});

describe("поиск по меню", () => {
  it("«плов» — блюдо под заказ с ценой и порцией", () => {
    const { lines } = findDishes(menu, "Есть у вас плов?", "ru");
    expect(lines).toEqual(["Блюда на заказ: Праздничный плов — 500 000, 1 кг — под заказ, звонить заранее"]);
  });

  it("«шашлыки» — весь раздел", () => {
    const { lines, total } = findDishes(menu, "сколько стоят шашлыки", "ru");
    expect(total).toBe(2);
    expect(lines[0]).toMatch(/^Шашлык: Шашлык из баранины — 45 000, 1 шт\.; Люля-кебаб — 40 000$/);
  });

  it("«супы» — «сейчас нет» помечено, блюдо без цены не показано", () => {
    const { lines } = findDishes(menu, "какие супы есть", "ru");
    expect(lines[0]).toMatch(/Шурпа — 60 000 — сейчас нет/);
    expect(lines[0]).not.toMatch(/Суп дня/);
  });

  it("по-узбекски новыми буквами — находит и отвечает узбекским названием и русским", () => {
    const { lines } = findDishes(menu, "Oş bormi?", "uz");
    expect(lines[0]).toMatch(/Bayram oşi \(Праздничный плов\) — 500 000, 1 kg/);
  });

  it("«что есть из супов» — родительный падеж тоже находит раздел", () => {
    expect(findDishes(menu, "что есть из супов", "ru").total).toBe(2);
  });

  it("чего нет в меню сайта — без выдуманной цены и без «в ресторане этого нет»", () => {
    const a = restaurantAnswer(open, menu, "пиво", "ru");
    expect(a.startsWith("«пиво» в опубликованном меню не нашлось")).toBe(true);
    expect(a).toMatch(/Цену не выдумывай и не утверждай, что этого нет в ресторане/);
  });

  it("найденное — в начале справки: при обрезке по квоте оно не пропадёт", () => {
    expect(restaurantAnswer(open, menu, "лагман", "ru").startsWith("НАЙДЕНО В МЕНЮ по «лагман»")).toBe(true);
  });

  it("справка к сообщению гостя: блюда нашлись — без разделов меню и правила питания, телефон есть", () => {
    const a = restaurantAnswer(open, menu, "Какие супы есть в ресторане?", "ru", { fromMessage: true });
    expect(a.startsWith("НАЙДЕНО В МЕНЮ")).toBe(true);
    expect(a).toMatch(/1206/);
    expect(a).not.toMatch(/РАЗДЕЛЫ МЕНЮ|ТОЛЬКО завтрак/);
    // Инструмент lookup_facts('menu') по-прежнему отдаёт и разделы.
    expect(restaurantAnswer(open, menu, "супы", "ru")).toMatch(/РАЗДЕЛЫ МЕНЮ/);
  });

  it("«обед включён?» — не поиск блюда, а правило о питании первым", () => {
    for (const q of ["обед включен?", "завтрак входит в стоимость", "is dinner included", "nonuşta kiritilganmi"]) {
      const a = restaurantAnswer(open, menu, q, "ru");
      expect(a.startsWith("В проживание входит ТОЛЬКО завтрак"), q).toBe(true);
      expect(a, q).not.toMatch(/не нашлось/);
    }
  });
});

describe("сведения о ресторане", () => {
  it("часы, обслуживание 20%, внутренний номер, доставка, ссылка на меню", () => {
    const a = restaurantAnswer(open, menu, "", "ru");
    expect(a).toMatch(/Часы работы: 09:00–23:00/);
    expect(a).toMatch(/обслуживание — \+20% к счёту/);
    expect(a).toMatch(/внутренний номер 1206/);
    expect(a).toMatch(/\+998 50 154 00 44/);
    expect(a).toMatch(/https:\/\/chimgandarbaza\.uz\/ru\/restaurant/);
    expect(a).toMatch(/Онлайн-заказа и брони столов на сайте нет/);
  });

  it("разделы с вилкой цен", () => {
    expect(menuSections(menu, "ru")).toBe("Супы (2): 60 000–65 000; Шашлык (2): 40 000–45 000; Блюда на заказ (1): 500 000");
  });

  it("раздел скрыт в админке — меню и ссылку не даём", () => {
    const a = restaurantAnswer({ ...open, state: "hidden" }, menu, "плов", "ru");
    expect(a).toMatch(/Меню ресторана на сайте сейчас скрыто/);
    expect(a).not.toMatch(/500 000|\/restaurant/);
  });

  it("база недоступна (пустое меню) — без выдуманных цен", () => {
    expect(restaurantAnswer(open, { categories: [], dishes: [] }, "плов", "ru")).toMatch(/Меню на сайте сейчас пустое.*Цен не выдумывай/);
  });

  it("часы не заданы — не придумывает", () => {
    expect(restaurantAnswer({ ...open, hoursOpen: "", hoursClose: "" }, menu, "", "ru")).toMatch(/Часы работы на сайте не указаны/);
  });
});
