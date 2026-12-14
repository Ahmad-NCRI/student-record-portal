const { getStudentsCollection } = require("../config/db");
const {
  validateStudentIdParam,
  validateStudentPayload,
} = require("../validators/studentValidator");

/**
 * Escapes regex special characters to safely build case-insensitive search patterns.
 */
function escapeRegex(value) {
  return value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

/**
 * Formats a MongoDB student document consistently for API responses.
 */
function formatStudent(doc) {
  return {
    studentId: doc.studentId,
    name: doc.name,
    department: doc.department,
    semester: doc.semester,
    email: doc.email,
    cgpa: doc.cgpa,
  };
}

const ALLOWED_SORT_FIELDS = new Set([
  "studentId",
  "name",
  "department",
  "semester",
  "cgpa",
]);

/**
 * Lists students with optional name search, department filter, sorting, and pagination.
 */
async function listStudents(req, res, next) {
  try {
    const collection = await getStudentsCollection();

    const search = typeof req.query.search === "string" ? req.query.search.trim() : "";
    const department =
      typeof req.query.department === "string" ? req.query.department.trim() : "";

    const rawPage = Number.parseInt(req.query.page, 10);
    const rawLimit = Number.parseInt(req.query.limit, 10);
    const page = Number.isFinite(rawPage) && rawPage > 0 ? rawPage : 1;
    const limit =
      Number.isFinite(rawLimit) && rawLimit > 0 ? Math.min(rawLimit, 100) : 15;

    const sortBy = ALLOWED_SORT_FIELDS.has(req.query.sortBy)
      ? req.query.sortBy
      : "studentId";
    const sortDir = req.query.sortOrder === "desc" ? -1 : 1;
    const sortSpec =
      sortBy === "studentId"
        ? { studentId: sortDir }
        : { [sortBy]: sortDir, studentId: 1 };

    const filter = {};
    if (search) {
      const pattern = escapeRegex(search);
      filter.$or = [
        { name: { $regex: pattern, $options: "i" } },
        { email: { $regex: pattern, $options: "i" } },
      ];
    }
    if (department && department.toUpperCase() !== "ALL") {
      filter.department = {
        $regex: `^${escapeRegex(department)}$`,
        $options: "i",
      };
    }

    const rawMinCgpa =
      typeof req.query.minCgpa === "string" ? req.query.minCgpa.trim() : "";
    const rawMaxCgpa =
      typeof req.query.maxCgpa === "string" ? req.query.maxCgpa.trim() : "";
    const minCgpa = rawMinCgpa !== "" ? Number(rawMinCgpa) : null;
    const maxCgpa = rawMaxCgpa !== "" ? Number(rawMaxCgpa) : null;

    if (
      (minCgpa !== null && (!Number.isFinite(minCgpa) || minCgpa < 0 || minCgpa > 4)) ||
      (maxCgpa !== null && (!Number.isFinite(maxCgpa) || maxCgpa < 0 || maxCgpa > 4))
    ) {
      return res.status(400).json({
        error: "CGPA range filters must be numbers between 0.00 and 4.00.",
      });
    }

    if (minCgpa !== null && maxCgpa !== null && minCgpa > maxCgpa) {
      return res.status(400).json({
        error: "Minimum CGPA cannot be greater than Maximum CGPA.",
      });
    }

    if (minCgpa !== null || maxCgpa !== null) {
      filter.cgpa = {};
      if (minCgpa !== null) filter.cgpa.$gte = minCgpa;
      if (maxCgpa !== null) filter.cgpa.$lte = maxCgpa;
    }

    const skip = (page - 1) * limit;

    const [docs, total, departments] = await Promise.all([
      collection
        .find(filter, { projection: { _id: 0 } })
        .sort(sortSpec)
        .skip(skip)
        .limit(limit)
        .toArray(),
      collection.countDocuments(filter),
      collection.distinct("department"),
    ]);

    const totalPages = Math.max(1, Math.ceil(total / limit));

    res.status(200).json({
      students: docs.map(formatStudent),
      pagination: {
        page,
        limit,
        total,
        totalPages,
      },
      departments: departments.filter(Boolean).sort(),
    });
  } catch (err) {
    next(err);
  }
}

/**
 * Retrieves a single student by studentId.
 */
async function getStudentById(req, res, next) {
  try {
    const idCheck = validateStudentIdParam(req.params.studentId);
    if (!idCheck.valid) {
      return res.status(400).json({ error: idCheck.error });
    }

    const collection = await getStudentsCollection();
    const doc = await collection.findOne(
      { studentId: idCheck.value },
      { projection: { _id: 0 } }
    );

    if (!doc) {
      return res.status(404).json({
        error: `Student with studentId ${idCheck.value} was not found.`,
      });
    }

    return res.status(200).json({ student: formatStudent(doc) });
  } catch (err) {
    return next(err);
  }
}

/**
 * Creates a new student document after validating input and checking duplicate studentId.
 */
async function createStudent(req, res, next) {
  try {
    const { errors, data } = validateStudentPayload(req.body, {
      requireStudentId: true,
    });
    if (errors.length > 0) {
      return res.status(400).json({
        error: errors[0].message,
        details: errors,
      });
    }

    const collection = await getStudentsCollection();
    const existing = await collection.findOne(
      { studentId: data.studentId },
      { projection: { _id: 1 } }
    );
    if (existing) {
      return res.status(409).json({
        error: `A student with studentId ${data.studentId} already exists.`,
      });
    }

    await collection.insertOne({ ...data });

    return res.status(201).json({
      message: "Student created successfully.",
      student: formatStudent(data),
    });
  } catch (err) {
    return next(err);
  }
}

/**
 * Updates editable fields for an existing student identified by studentId.
 */
async function updateStudent(req, res, next) {
  try {
    const idCheck = validateStudentIdParam(req.params.studentId);
    if (!idCheck.valid) {
      return res.status(400).json({ error: idCheck.error });
    }

    if (
      req.body &&
      req.body.studentId !== undefined &&
      Number(req.body.studentId) !== idCheck.value
    ) {
      return res.status(400).json({
        error: "studentId cannot be changed during update.",
      });
    }

    const { errors, data } = validateStudentPayload(req.body, {
      requireStudentId: false,
    });
    if (errors.length > 0) {
      return res.status(400).json({
        error: errors[0].message,
        details: errors,
      });
    }

    const collection = await getStudentsCollection();
    const updatedDoc = await collection.findOneAndUpdate(
      { studentId: idCheck.value },
      { $set: data },
      { returnDocument: "after", projection: { _id: 0 } }
    );

    if (!updatedDoc) {
      return res.status(404).json({
        error: `Student with studentId ${idCheck.value} was not found.`,
      });
    }

    return res.status(200).json({
      message: "Student updated successfully.",
      student: formatStudent(updatedDoc),
    });
  } catch (err) {
    return next(err);
  }
}

/**
 * Deletes a student document by studentId.
 */
async function deleteStudent(req, res, next) {
  try {
    const idCheck = validateStudentIdParam(req.params.studentId);
    if (!idCheck.valid) {
      return res.status(400).json({ error: idCheck.error });
    }

    const collection = await getStudentsCollection();
    const result = await collection.deleteOne({ studentId: idCheck.value });

    if (result.deletedCount === 0) {
      return res.status(404).json({
        error: `Student with studentId ${idCheck.value} was not found.`,
      });
    }

    return res.status(200).json({
      message: `Student ${idCheck.value} deleted successfully.`,
      studentId: idCheck.value,
    });
  } catch (err) {
    return next(err);
  }
}

/**
 * Returns the next available positive integer studentId (max + 1).
 */
async function getNextStudentId(_req, res, next) {
  try {
    const collection = await getStudentsCollection();
    const latest = await collection
      .find({}, { projection: { _id: 0, studentId: 1 } })
      .sort({ studentId: -1 })
      .limit(1)
      .toArray();
    const maxId =
      latest.length > 0 && Number.isFinite(latest[0].studentId)
        ? latest[0].studentId
        : 0;
    return res.status(200).json({ nextStudentId: maxId + 1 });
  } catch (err) {
    return next(err);
  }
}

module.exports = {
  listStudents,
  getNextStudentId,
  getStudentById,
  createStudent,
  updateStudent,
  deleteStudent,
};
