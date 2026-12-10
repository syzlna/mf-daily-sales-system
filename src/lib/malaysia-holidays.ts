// Malaysian national public holidays (observed in Penang, Kedah and Perak).
// Islamic, Chinese, Hindu and Buddhist dates follow the published 2026 calendar
// and can shift by a day on official announcement — HQ should confirm each year.
export const MALAYSIA_HOLIDAYS: Record<string, string> = {
  "2026-01-01": "New Year's Day",
  "2026-02-01": "Thaipusam",
  "2026-02-17": "Chinese New Year",
  "2026-02-18": "Chinese New Year (2nd day)",
  "2026-03-21": "Hari Raya Aidilfitri",
  "2026-03-22": "Hari Raya Aidilfitri (2nd day)",
  "2026-05-01": "Labour Day",
  "2026-05-27": "Hari Raya Haji",
  "2026-05-31": "Wesak Day",
  "2026-06-01": "Agong's Birthday",
  "2026-06-17": "Awal Muharram",
  "2026-08-25": "Maulidur Rasul",
  "2026-08-31": "Merdeka Day",
  "2026-09-16": "Malaysia Day",
  "2026-11-08": "Deepavali",
  "2026-12-25": "Christmas Day",
};
export const holidayName = (date: string) => MALAYSIA_HOLIDAYS[date];
