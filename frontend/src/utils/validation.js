const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const PHONE_PATTERN = /^[6-9]\d{9}$/;

export function normalizePhone(value) {
  return String(value ?? '')
    .replace(/[\s-]/g, '')
    .replace(/^\+91/, '');
}

export function validateEmail(value) {
  const email = String(value ?? '').trim();

  if (!email) {
    return 'Enter your email address.';
  }

  if (!EMAIL_PATTERN.test(email)) {
    return 'Enter a valid email address.';
  }

  return '';
}

function validateEmailField(value) {
  return validateEmail(value);
}

export function validatePhone(value) {
  const digits = normalizePhone(value);

  if (!digits) {
    return 'Enter your phone number.';
  }

  if (!PHONE_PATTERN.test(digits)) {
    return 'Enter a 10-digit mobile number starting with 6, 7, 8 or 9.';
  }

  return '';
}

export function validateNewPassword(password) {
  if (!password) {
    return 'Create a password.';
  }

  if (password.length < 8) {
    return 'Use at least 8 characters.';
  }

  if (!/\d/.test(password)) {
    return 'Add at least one number.';
  }

  return '';
}

export function validateLogin({ email, password }) {
  const errors = {};
  const emailError = validateEmailField(email);

  if (emailError) {
    errors.email = emailError;
  }

  if (!password) {
    errors.password = 'Enter your password.';
  }

  return errors;
}

export function validateRegistration({
  fullName,
  email,
  phone,
  password,
  confirmPassword,
}) {
  const errors = {};
  const emailError = validateEmailField(email);
  const phoneError = validatePhone(phone);

  if (!fullName.trim()) {
    errors.fullName = 'Enter your full name.';
  } else if (fullName.trim().length < 2) {
    errors.fullName = 'Enter at least 2 characters.';
  }

  if (emailError) {
    errors.email = emailError;
  }

  if (phoneError) {
    errors.phone = phoneError;
  }

  const passwordError = validateNewPassword(password);
  if (passwordError) {
    errors.password = passwordError;
  }

  if (!confirmPassword) {
    errors.confirmPassword = 'Confirm your password.';
  } else if (confirmPassword !== password) {
    errors.confirmPassword = 'Passwords do not match.';
  }

  return errors;
}

export function validateProfile({ fullName, phone }) {
  const errors = {};
  const name = String(fullName ?? '').trim();

  if (!name) {
    errors.fullName = 'Enter your full name.';
  } else if (name.length < 2) {
    errors.fullName = 'Enter at least 2 characters.';
  }

  const phoneError = validatePhone(phone);
  if (phoneError) {
    errors.phone = phoneError;
  }

  return errors;
}

export function validatePasswordReset({ password, confirmPassword }) {
  const errors = {};
  const passwordError = validateNewPassword(password);

  if (passwordError) {
    errors.password = passwordError;
  }

  if (!confirmPassword) {
    errors.confirmPassword = 'Confirm your password.';
  } else if (confirmPassword !== password) {
    errors.confirmPassword = 'Passwords do not match.';
  }

  return errors;
}

export function focusFirstInvalidField(errors, fieldOrder) {
  const firstInvalidField = fieldOrder.find((field) => errors[field]);

  if (firstInvalidField) {
    document.getElementById(firstInvalidField)?.focus();
  }
}
