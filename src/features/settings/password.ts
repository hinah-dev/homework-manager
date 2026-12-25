export const MIN_PASSWORD_LENGTH = 8;
/** 保存に使う方式 (bcrypt) が区別できる長さ */
const MAX_PASSWORD_BYTES = 72;

/** 新しいパスワードに問題があれば、その説明を返す */
export function checkNewPassword(current: string, next: string, confirm: string): string | null {
  if (next !== confirm) return "新しいパスワードが、確認の欄と違います。";
  if (next === current) return "今と違うパスワードにしてください。";
  if (next.length < MIN_PASSWORD_LENGTH) {
    return `新しいパスワードは、${MIN_PASSWORD_LENGTH}文字以上にしてください。`;
  }
  if (new TextEncoder().encode(next).length > MAX_PASSWORD_BYTES) {
    return "新しいパスワードが長すぎます。英数字で72文字までにしてください。";
  }
  return null;
}
