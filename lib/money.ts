/** All money is integer paisa. */
export const toPaisa = (taka: number | string) => Math.round(Number(taka || 0) * 100);
export const toTaka = (paisa: number) => paisa / 100;
