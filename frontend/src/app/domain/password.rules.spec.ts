import { describe, expect, it } from 'vitest';
import { validNewPassword } from './password.rules';

describe('password UTF-8 limits', () => {
  it('accepts the byte boundary for Latin and Thai passwords', () => {
    for (const password of ['password', 'a'.repeat(72), 'ก'.repeat(24)]) expect(validNewPassword(password)).toBe(true);
  });
  it('rejects short passwords and byte overflow without truncating', () => {
    for (const password of ['', 'short', 'a'.repeat(73), 'ก'.repeat(25)]) expect(validNewPassword(password)).toBe(false);
  });
});
