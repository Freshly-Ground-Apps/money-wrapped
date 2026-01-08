import { pipeline, env } from "@xenova/transformers";

env.allowLocalModels = false;
export const getUKMonthMMM = (ukDate: string): string => {
  const [day, month, year] = ukDate.split("/");
  const date = new Date(Number(year), Number(month) - 1, Number(day));

  return date.toLocaleString("en-GB", { month: "short" });
};
export const getUKMonthIndex = (ukDate: string): number => {
  const [day, month, year] = ukDate.split("/");
  return Number(month) + 1;
};
