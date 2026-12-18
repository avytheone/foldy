import { t, type Text } from "../ideas.ts"

export interface Note { text: Text; defaultValue?: unknown; aliases?: string[]; example?: string }
export const note = (en: string, ru: string, aliases = "", example?: string): Note => ({
  text: t(en, ru),
  ...(aliases ? { aliases: aliases.split(" ") } : {}),
  ...(example ? { example } : {}),
})

export const identity = {
  id: note("Nonblank model ID, part of the service key and the stored model’s identity.",
    "Непустой идентификатор модели. Входит в ключ сервиса и сохраняется вместе с параметрами."),
  version: note("Positive safe integer chosen by the author. Change it when a new formula or unit makes an earlier fit incompatible.",
    "Положительное целое в безопасном диапазоне. Смените версию при изменении формулы или единиц, если предыдущая модель больше не подходит."),
}
