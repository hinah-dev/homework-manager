/** 新しい問題の下書きは、いくつでも残せるように1つずつ別の名前にする */
const KEY = "problem:new";
/** 前の版が残した、名前のない下書き */
const UNNAMED = "old";

export const newDraftKey = (name: string) => (name === UNNAMED ? KEY : `${KEY}:${name}`);

export function newDraftName(key: string): string | null {
  if (key === KEY) return UNNAMED;
  return key.startsWith(`${KEY}:`) ? key.slice(KEY.length + 1) : null;
}

export const newProblemUrl = (name: string = crypto.randomUUID()) => `/problems/new?draft=${name}`;
