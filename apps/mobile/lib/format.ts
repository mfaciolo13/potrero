export const formatMoney = (amount: number) => `$${Math.round(amount).toString().replace(/\B(?=(\d{3})+(?!\d))/g, ".")}`;

export const formatDayMonth = (iso: string) => {
  const [, month = "", day = ""] = iso.split("-");
  return `${Number(day)}/${Number(month)}`;
};
