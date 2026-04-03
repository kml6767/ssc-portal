/**
 * Generates a random alphanumeric captcha of given length
 * Avoids confusing characters like O, 0, I, 1
 */
export const generateCaptcha = (length = 5) => {
  const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789'; // Removed I, 1, O, 0
  let captcha = '';
  for (let i = 0; i < length; i++) {
    captcha += chars.charAt(Math.floor(Math.random() * chars.length));
  }
  return captcha;
};
