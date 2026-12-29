export function validNewPassword(password: string): boolean {
  return password.length >= 8 && new TextEncoder().encode(password).byteLength <= 72;
}
