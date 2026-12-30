import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { imageRetry, imageRetryScript } from "@/lib/image-retry";

/** Обрыв сети (30.12.2026): фото, которое не загрузилось, пробуем ещё раз. */
const add = (src: string) => {
  const img = document.createElement("img");
  img.setAttribute("src", src);
  document.body.appendChild(img);
  return img;
};

describe("повторная загрузка фото", () => {
  beforeEach(() => vi.useFakeTimers());
  afterEach(() => vi.useRealTimers());

  it("свой кадр — ещё три попытки, потом тишина; вернулась сеть — сразу", () => {
    imageRetry();
    const img = add("/images/x.jpg");
    const set = vi.spyOn(img, "setAttribute");
    for (let i = 0; i < 6; i++) {
      img.dispatchEvent(new Event("error"));
      vi.advanceTimersByTime(20_000);
    }
    expect(set).toHaveBeenCalledTimes(3);
    expect(set).toHaveBeenCalledWith("src", "/images/x.jpg");
    window.dispatchEvent(new Event("online"));
    expect(set).toHaveBeenCalledTimes(4);
  });

  it("загрузился со второй попытки — больше не трогаем", () => {
    const img = add("/images/y.jpg");
    const set = vi.spyOn(img, "setAttribute");
    img.dispatchEvent(new Event("error"));
    img.dispatchEvent(new Event("load"));
    vi.advanceTimersByTime(60_000);
    window.dispatchEvent(new Event("online"));
    expect(set).not.toHaveBeenCalled();
  });

  it("чужие картинки не перезапрашиваем", () => {
    const img = add("https://mc.yandex.ru/watch/1");
    const set = vi.spyOn(img, "setAttribute");
    img.dispatchEvent(new Event("error"));
    vi.advanceTimersByTime(60_000);
    expect(set).not.toHaveBeenCalled();
  });

  it("строка для <head> — самодостаточная функция", () => {
    expect(() => new Function(imageRetryScript)).not.toThrow();
  });
});
