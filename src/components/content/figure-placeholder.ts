/** AI が描き直せなかった図の場所。「（図）」か「（図：回路の写真）」と書かれている */
const PLACEHOLDER = /（図(?:[：:][^（）\n]*)?）/;

export const findFigurePlaceholder = (text: string) => text.match(PLACEHOLDER)?.[0] ?? null;
