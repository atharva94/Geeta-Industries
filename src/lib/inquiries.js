export const inquiryServices = ['Precision machining', 'Screws, shafts & rollers', 'Fabrication & machine spares', 'Other'];
export const inquiryStatuses = ['New', 'Reviewed', 'Closed'];

export function prepareInquiry(input) {
  const limits = { name: 120, company: 160, phone: 30, email: 254, service: 80, material: 120, quantity: 80, requirements: 4000 };
  const values = Object.fromEntries(Object.keys(limits).map(key => [key, String(input[key] ?? '').trim()]));
  const errors = {};
  for (const [key, limit] of Object.entries(limits)) {
    if (values[key].length > limit) errors[key] = `Please use ${limit} characters or fewer.`;
  }
  if (!values.name) errors.name = 'Please enter your name.';
  if (!/^\+?[\d(). -]+$/.test(values.phone) || values.phone.replace(/\D/g, '').length < 7 || values.phone.replace(/\D/g, '').length > 15) {
    errors.phone = 'Enter a phone number with 7 to 15 digits, including your country code if needed.';
  }
  if (values.email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(values.email)) errors.email = 'Please enter a valid email address.';
  if (!inquiryServices.includes(values.service)) errors.service = 'Please select the type of work.';
  if (!values.requirements) errors.requirements = 'Please describe what you need.';
  return { values, errors };
}
