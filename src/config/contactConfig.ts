export const SMART_LEARNING_WHATSAPP = 'https://wa.me/923175897243';
export const SMART_LEARNING_WHATSAPP_DIGITS = '923175897243';
export const SMART_LEARNING_WHATSAPP_E164 = '+923175897243';
export const SMART_LEARNING_WHATSAPP_DISPLAY = '0317-5897243';
export const SMART_LEARNING_CAMPUS_ADDRESS =
  'Wah Cantt, Barrier No. 3, Ahmad Nagar Stop';

export function buildSmartLearningWhatsAppLink(message?: string): string {
  if (!message || !message.trim()) return SMART_LEARNING_WHATSAPP;
  return `${SMART_LEARNING_WHATSAPP}?text=${encodeURIComponent(message.trim())}`;
}
