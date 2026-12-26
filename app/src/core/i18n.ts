export const translator = (english: boolean) => (zh: string, en: string) => english ? en : zh;
export function clientEnglish() {
  return document.documentElement.lang === 'en';
}
