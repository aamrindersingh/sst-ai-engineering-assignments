export const ID_PATTERN = /^[A-Za-z0-9_-]{1,100}$/;

export function validId(value) {
  return typeof value === 'string' && ID_PATTERN.test(value);
}

export function validPrompt(value) {
  return typeof value === 'string' && value.trim().length > 0 && value.length <= 4000;
}
