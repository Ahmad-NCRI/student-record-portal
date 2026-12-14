const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

/**
 * Parses a strict integer value (rejects floats, trailing characters, booleans, and empty strings).
 */
function parseStrictInteger(value) {
  if (typeof value === "number") {
    return Number.isInteger(value) ? value : null;
  }
  if (typeof value === "string") {
    const trimmed = value.trim();
    if (!/^-?\d+$/.test(trimmed)) return null;
    const parsed = Number(trimmed);
    return Number.isSafeInteger(parsed) ? parsed : null;
  }
  return null;
}

/**
 * Parses a strict finite number for numeric fields such as CGPA.
 */
function parseStrictNumber(value) {
  if (typeof value === "number") {
    return Number.isFinite(value) ? value : null;
  }
  if (typeof value === "string") {
    const trimmed = value.trim();
    if (!trimmed) return null;
    const parsed = Number(trimmed);
    return Number.isFinite(parsed) ? parsed : null;
  }
  return null;
}

/**
 * Validates the :studentId route parameter as a positive integer.
 */
function validateStudentIdParam(rawId) {
  const id = parseStrictInteger(rawId);
  if (id === null || id <= 0) {
    return { valid: false, error: "studentId must be a positive integer." };
  }
  return { valid: true, value: id };
}

/**
 * Validates request payload for creating or updating a student document.
 */
function validateStudentPayload(body, { requireStudentId = true } = {}) {
  if (!body || typeof body !== "object" || Array.isArray(body)) {
    return {
      errors: [{ field: "body", message: "Request body must be a JSON object." }],
      data: null,
    };
  }

  const errors = [];
  const data = {};

  if (requireStudentId) {
    const studentId = parseStrictInteger(body.studentId);
    if (studentId === null || studentId <= 0) {
      errors.push({
        field: "studentId",
        message: "studentId must be a positive integer.",
      });
    } else {
      data.studentId = studentId;
    }
  }

  if (typeof body.name !== "string" || !body.name.trim()) {
    errors.push({
      field: "name",
      message: "name is required and must be a non-empty string.",
    });
  } else {
    data.name = body.name.trim();
  }

  if (typeof body.department !== "string" || !body.department.trim()) {
    errors.push({
      field: "department",
      message: "department is required and must be a non-empty string.",
    });
  } else {
    data.department = body.department.trim();
  }

  const semester = parseStrictInteger(body.semester);
  if (semester === null || semester < 1 || semester > 8) {
    errors.push({
      field: "semester",
      message: "semester must be an integer between 1 and 8.",
    });
  } else {
    data.semester = semester;
  }

  if (typeof body.email !== "string" || !EMAIL_REGEX.test(body.email.trim())) {
    errors.push({
      field: "email",
      message: "email must be a valid email address.",
    });
  } else {
    data.email = body.email.trim().toLowerCase();
  }

  const cgpa = parseStrictNumber(body.cgpa);
  if (cgpa === null || cgpa < 0 || cgpa > 4) {
    errors.push({
      field: "cgpa",
      message: "cgpa must be a number between 0.00 and 4.00.",
    });
  } else {
    data.cgpa = Number(cgpa.toFixed(2));
  }

  return { errors, data: errors.length === 0 ? data : null };
}

module.exports = {
  validateStudentIdParam,
  validateStudentPayload,
};
