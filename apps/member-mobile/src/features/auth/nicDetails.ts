/**
 * The date of birth and sex printed into a Sri Lankan NIC number, used only to pre-fill A13 ("Filled
 * from your NIC. Check it is correct."). The member can change both; the API checks the date again.
 *
 * Old numbers: YY DDD NNN V/X (born 19YY). New numbers: YYYY DDD NNNNN. DDD is the day of the year,
 * plus 500 for women, counted as if February always had 29 days.
 */
const MONTH_DAYS = [31, 29, 31, 30, 31, 30, 31, 31, 30, 31, 30, 31];

export type NicDetails = { dob: string; gender: 'male' | 'female' };

export function nicDetails(raw: string): NicDetails | null {
  const nic = raw.replace(/\s+/g, '').toUpperCase();
  let year: number;
  let day: number;
  if (/^\d{9}[VX]$/.test(nic)) {
    year = 1900 + Number(nic.slice(0, 2));
    day = Number(nic.slice(2, 5));
  } else if (/^\d{12}$/.test(nic)) {
    year = Number(nic.slice(0, 4));
    day = Number(nic.slice(4, 7));
  } else {
    return null;
  }
  const gender = day > 500 ? 'female' : 'male';
  if (day > 500) day -= 500;
  if (day < 1 || day > 366) return null;

  let month = 0;
  while (day > MONTH_DAYS[month]) {
    day -= MONTH_DAYS[month];
    month += 1;
  }
  // 29 February in a year without one cannot be a real birthday: leave the date for the member.
  const isLeap = (year % 4 === 0 && year % 100 !== 0) || year % 400 === 0;
  if (month === 1 && day === 29 && !isLeap) return null;

  const pad = (value: number) => String(value).padStart(2, '0');
  return { dob: `${year}-${pad(month + 1)}-${pad(day)}`, gender };
}
