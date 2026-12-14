const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const passwordRegex = /^(?=.*[A-Z])(?=.*[^A-Za-z0-9]).{8,16}$/;

function checkName(name: unknown) {
  return typeof name === 'string' && name.length >= 20 && name.length <= 60;
}

function checkEmail(email: unknown) {
  return typeof email === 'string' && emailRegex.test(email);
}

function checkAddress(address: unknown) {
  return typeof address === 'string' && address.length > 0 && address.length <= 400;
}

function checkPassword(password: unknown) {
  return typeof password === 'string' && passwordRegex.test(password);
}

function validateUser({ name, email, address, password }: Record<string, unknown>) {
  const errors: string[] = [];
  if (!checkName(name)) errors.push('Name must be between 20 and 60 characters');
  if (!checkEmail(email)) errors.push('Enter a valid email');
  if (!checkAddress(address)) errors.push('Address is required and can be at most 400 characters');
  if (!checkPassword(password)) {
    errors.push('Password must be 8-16 characters with one uppercase letter and one special character');
  }
  return errors;
}

export { checkName, checkEmail, checkAddress, checkPassword, validateUser };
