import type { Part } from "./routes.ts"
import { t, type Text } from "./ideas.ts"

type Stage = { task: Text; last: string; exercise: Text; explanation: Text }
export const course: Record<Part, Stage> = {
  orders: {
    task: t("Prepare a purchase order with a $120 budget. Explain how a missing or duplicated price could change the bill.",
      "Соберите заказ в пределах 120 долларов. Объясните, как пропущенная или повторная цена повлияет на счёт."),
    last: "arithmetic",
    exercise: t("There is one copy of Relay and there are two of Orbit. A copy costs $12 and $14 respectively. The target is six of each. The supplier sends two prices for Orbit. Can you approve a $116 invoice?",
      "На полке одна копия Relay и две Orbit. Цена за копию — 12 и 14 долларов соответственно. Нужно по шесть экземпляров. Поставщик прислал две цены для Orbit. Можно ли одобрить счёт на 116 долларов?"),
    explanation: t("Five times 12 plus four times 14 gives $116 with a single valid quote for each release. Ask which Orbit quote applies. A many-to-one join detects the duplicate. Choosing the first row could silently pick an old price.",
      "Пять раз по 12 и четыре раза по 14 дают 116 долларов при одной действующей цене на издание. Выясните, какая цена Orbit актуальна. Соединение «многие к одному» обнаружит повтор. Если брать первую строку, можно случайно выбрать старую цену."),
  },
  closing: {
    task: t("Investigate a discrepancy at the till. Distinguish a missing reading from a zero and make details and totals agree.",
      "Проверьте, почему число чеков расходится с итогом. Отличите пропущенный замер от нуля."),
    last: "execution",
    exercise: t("The preview contains two receipts. The total counts three. The till acquired one more receipt between the reads. How can you tell a real discrepancy from a timing issue?",
      "В предпросмотре два чека, в итоговой строке три. Между чтениями касса приняла ещё один чек. Как отличить ошибку отчёта от рассинхронизации?"),
    explanation: t("First check the preview limit. Then run both queries inside one Frame.withMaterialized callback on the same input. Compare a full count with the total on that snapshot. Record the input revision. A shared executor alone permits two reads.",
      "Сначала проверьте предел предпросмотра. Затем выполните оба запроса к одному снимку внутри Frame.withMaterialized. Сверьте полный счётчик с итогом на этом снимке. Запишите версию входа. Общий исполнитель допускает два независимых чтения."),
  },
  trial: {
    task: t("Analyze a randomized trial. Distinguish evidence of a gain from evidence that the gain covers the cost of the shelf.",
      "Разберите рандомизированный эксперимент. Выясните, достаточно ли прибавки в продажах, чтобы отдать место полки под кабину."),
    last: "resampling",
    exercise: t("Twelve comparable pairs give a mean gain of two copies with a 95% confidence interval from 0.59 to 3.41. The shelf sells two per shift. What can you tell the owner?",
      "По 12 сопоставимым парам средняя прибавка равна двум копиям, 95%-й доверительный интервал — от 0,59 до 3,41. Полка приносит две продажи за смену. Что сказать владелице?"),
    explanation: t("The experiment supports a positive average gain under its assumptions. The interval includes gains smaller and larger than two. We still risk losing sales if we remove the shelf. Agree on a tolerable loss and a plan for gathering additional evidence before the next test.",
      "При принятых предпосылках данные говорят в пользу положительной средней прибавки. В интервал попадают и значения меньше двух, и значения больше двух. Убрав полку, всё ещё можно потерять продажи. Перед новой проверкой договоритесь о допустимых потерях и плане сбора данных."),
  },
  models: {
    task: t("Build a prediction using only information available before opening. Investigate an unusual night.",
      "Сделайте прогноз по сведениям, доступным до открытия. Проверьте, как на него повлияла необычная смена."),
    last: "diagnostics",
    exercise: t("On launch night the shop had four copies, sold all four and welcomed sixty visitors. Should a model of ordinary demand treat four as the demand at sixty visitors?",
      "На премьере было 60 посетителей. Магазин открылся с четырьмя копиями и продал все четыре. Можно ли считать, что при 60 посетителях спрос равен четырём?"),
    explanation: t("Four is a lower bound. Stock capped the observed sales. Record availability, distinguish launches from ordinary shifts and validate on later shifts with enough stock. Cook’s distance identifies a sensitive fit. Business context explains why.",
      "Четыре — нижняя граница. Продажи ограничены запасом. Фиксируйте наличие товара, отделяйте премьеры от обычных смен и проверяйте модель на будущих сменах с достаточным запасом. Расстояние Кука указывает на чувствительность оценки. Причину подсказывают условия продажи."),
  },
  series: {
    task: t("Order a week’s stock and schedule staff for Saturday. Defend two different ways of scoring a forecast.",
      "Закажите запас на неделю и запланируйте субботнюю смену. Обоснуйте два способа оценки прогноза."),
    last: "backtesting",
    exercise: t("Two models both predict 35 sales in a week. One predicts five every day. The other predicts ten on Saturday. The shop sold ten on Saturday and 35 in total. Which model wins?",
      "Две модели прогнозируют по 35 продаж за неделю. Первая даёт по пять каждый день, вторая даёт десять на субботу. Факт — десять в субботу и 35 за неделю. Кто победил?"),
    explanation: t("Both match the weekly total. The second matches Saturday. For a daily score we need the other six errors. To pick a future rule, repeat the comparison across multiple cutoffs and keep a final period untouched. A stock decision also needs the cost of missing a sale.",
      "Обе угадали сумму за неделю. Вторая угадала субботу. Для оценки по дням нужны ещё шесть ошибок. Для выбора правила повторите сравнение на нескольких датах и оставьте последний период для независимой проверки. При закупке важна ещё и цена упущенной продажи."),
  },
}
