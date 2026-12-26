export const MAX_PHOTO_BYTES = 400000;
export const QUESTION_TYPES = [
  { value:'short', label:'Short answer' },
  { value:'long', label:'Long answer' },
  { value:'number', label:'Number' },
  { value:'choice', label:'Choose one' },
  { value:'multiple', label:'Choose multiple' },
];

export function normalizePhone(value) {
  let digits = value.replace(/\D/g, '');
  if (digits.length === 12 && digits.startsWith('91')) digits = digits.slice(2);
  if (digits.length === 11 && digits.startsWith('0')) digits = digits.slice(1);
  return digits;
}

export function validateVolunteer({ name, email, phone, photo, consent }) {
  if (!name.trim() || name.trim().length > 120) return 'Enter your full name.';
  if (email.length > 254 || !/^[a-z0-9._%+\-]+@[a-z0-9.\-]+\.[a-z]{2,}$/i.test(email.trim())) return 'Enter a valid email address.';
  if (!/^[6-9]\d{9}$/.test(normalizePhone(phone))) return 'Enter a valid 10-digit Indian mobile number.';
  if (!photo) return 'Please add a profile photo.';
  if (!consent) return 'Please agree to the use of your details.';
  return '';
}

export async function compressPhoto(file) {
  if (!['image/jpeg','image/png','image/webp'].includes(file.type) || file.size > 12 * 1024 * 1024) throw new Error('Please choose a JPG, PNG or WebP photo under 12 MB.');
  const url = URL.createObjectURL(file);
  try {
    const bitmap = await new Promise((resolve,reject) => {
      const image = new Image();
      image.onload = () => resolve(image);
      image.onerror = () => reject(new Error('Could not open the photo. Please choose another one.'));
      image.src = url;
    });
    let maxSide = 1280;
    for (let attempt = 0; attempt < 5; attempt++) {
      const scale = Math.min(1, maxSide / Math.max(bitmap.width, bitmap.height));
      const canvas = document.createElement('canvas');
      canvas.width = Math.max(1, Math.round(bitmap.width * scale));
      canvas.height = Math.max(1, Math.round(bitmap.height * scale));
      const context = canvas.getContext('2d');
      if (!context) throw new Error('Could not prepare the photo. Please try another image.');
      context.fillStyle = '#fff'; context.fillRect(0,0,canvas.width,canvas.height);
      context.drawImage(bitmap,0,0,canvas.width,canvas.height);
      const blob = await new Promise(resolve => canvas.toBlob(resolve,'image/jpeg',0.78));
      if (blob && blob.size <= MAX_PHOTO_BYTES) {
        return await new Promise((resolve,reject) => {
          const reader = new FileReader();
          reader.onerror = () => reject(new Error('Could not read the photo.'));
          reader.onload = () => resolve(String(reader.result).split(',')[1]);
          reader.readAsDataURL(blob);
        });
      }
      maxSide = Math.round(maxSide * 0.72);
    }
    throw new Error('The photo is too large. Please choose a smaller one.');
  } finally { URL.revokeObjectURL(url); }
}
