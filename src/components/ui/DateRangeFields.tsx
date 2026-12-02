"use client";

import { useState } from "react";
import { DatePicker } from "./DatePicker";
import { checkoutStillValid, nextDayISO } from "@/lib/date-range";

type Locale = "ru" | "uz" | "en";

/**
 * Пара «заезд — выезд» для поиска на главной, в каталоге и на /bron.
 *
 * Два независимых календаря давали поставить выезд раньше заезда — и гость
 * уходил в движок Exely с перевёрнутыми датами. Здесь выезд открывается со дня
 * после заезда, а неподходящий выезд сбрасывается, когда заезд передвинули.
 * Возвращает два поля без обёртки: их раскладывает сетка формы.
 */
export function DateRangeFields({
  locale,
  checkinLabel,
  checkoutLabel,
  defaultCheckin = "",
  defaultCheckout = "",
}: {
  locale: Locale;
  checkinLabel: string;
  checkoutLabel: string;
  defaultCheckin?: string;
  defaultCheckout?: string;
}) {
  const [checkin, setCheckin] = useState(defaultCheckin);
  const [checkout, setCheckout] = useState(checkoutStillValid(defaultCheckin, defaultCheckout) ? defaultCheckout : "");
  return (
    <>
      <DatePicker
        name="checkin"
        label={checkinLabel}
        defaultValue={defaultCheckin}
        locale={locale}
        minToday
        onChange={(v) => {
          setCheckin(v);
          if (!checkoutStillValid(v, checkout)) setCheckout("");
        }}
      />
      <DatePicker
        name="checkout"
        label={checkoutLabel}
        defaultValue={checkout}
        locale={locale}
        minToday
        minDate={checkin ? nextDayISO(checkin) : undefined}
        value={checkout}
        onChange={setCheckout}
      />
    </>
  );
}
