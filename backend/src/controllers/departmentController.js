const {
  getDepartmentsCollection,
  getStudentsCollection,
} = require("../config/db");

const DEFAULT_DEPARTMENTS = [
  { code: "CS", name: "Computer Science" },
  { code: "SE", name: "Software Engineering" },
];

const CODE_REGEX = /^[A-Za-z0-9]{2,10}$/;

function escapeRegex(value) {
  return value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

/**
 * Seeds initial departments from defaults and existing student records on first access.
 */
async function ensureSeededDepartments(deptColl, studentsColl) {
  const count = await deptColl.countDocuments();
  if (count > 0) return;

  const distinctStudentDepts = await studentsColl.distinct("department");
  const seen = new Set();
  const initialDocs = [];

  for (const def of DEFAULT_DEPARTMENTS) {
    seen.add(def.code);
    initialDocs.push({
      code: def.code,
      name: def.name,
      createdAt: new Date(),
    });
  }

  for (const rawCode of distinctStudentDepts) {
    if (typeof rawCode !== "string") continue;
    const code = rawCode.trim().toUpperCase();
    if (!code || seen.has(code)) continue;
    seen.add(code);
    initialDocs.push({
      code,
      name: code,
      createdAt: new Date(),
    });
  }

  if (initialDocs.length > 0) {
    await deptColl.insertMany(initialDocs);
  }
}

/**
 * Lists all managed departments along with their current enrolled student counts.
 */
async function listDepartments(req, res, next) {
  try {
    const [deptColl, studentsColl] = await Promise.all([
      getDepartmentsCollection(),
      getStudentsCollection(),
    ]);

    await ensureSeededDepartments(deptColl, studentsColl);

    const [docs, counts] = await Promise.all([
      deptColl.find({}, { projection: { _id: 0, code: 1, name: 1 } }).sort({ code: 1 }).toArray(),
      studentsColl
        .aggregate([
          { $group: { _id: { $toUpper: "$department" }, count: { $sum: 1 } } },
        ])
        .toArray(),
    ]);

    const countMap = new Map(counts.map((c) => [c._id, c.count]));
    const departments = docs.map((d) => ({
      code: d.code,
      name: d.name,
      studentCount: countMap.get(d.code.toUpperCase()) || 0,
    }));

    return res.status(200).json({ departments });
  } catch (err) {
    return next(err);
  }
}

/**
 * Creates a new department record after validating uniqueness and format.
 */
async function createDepartment(req, res, next) {
  try {
    const body = req.body;
    if (!body || typeof body !== "object" || Array.isArray(body)) {
      return res.status(400).json({ error: "Request body must be a JSON object." });
    }

    const rawCode = typeof body.code === "string" ? body.code.trim().toUpperCase() : "";
    const rawName = typeof body.name === "string" ? body.name.trim() : "";

    if (!CODE_REGEX.test(rawCode)) {
      return res.status(400).json({
        error: "Department code must be 2–10 letters or numbers (e.g., AI, CS, BBA).",
      });
    }

    if (!rawName || rawName.length > 80) {
      return res.status(400).json({
        error: "Department name is required (max 80 characters).",
      });
    }

    const [deptColl, studentsColl] = await Promise.all([
      getDepartmentsCollection(),
      getStudentsCollection(),
    ]);

    await ensureSeededDepartments(deptColl, studentsColl);

    const existing = await deptColl.findOne({
      code: { $regex: `^${escapeRegex(rawCode)}$`, $options: "i" },
    });
    if (existing) {
      return res.status(409).json({
        error: `Department ${rawCode} already exists.`,
      });
    }

    await deptColl.insertOne({
      code: rawCode,
      name: rawName,
      createdAt: new Date(),
    });

    const studentCount = await studentsColl.countDocuments({
      department: { $regex: `^${escapeRegex(rawCode)}$`, $options: "i" },
    });

    return res.status(201).json({
      message: `Department ${rawCode} created successfully.`,
      department: {
        code: rawCode,
        name: rawName,
        studentCount,
      },
    });
  } catch (err) {
    return next(err);
  }
}

/**
 * Deletes an unused department by code. Rejects deletion if students are enrolled in it.
 */
async function deleteDepartment(req, res, next) {
  try {
    const rawCode =
      typeof req.params.code === "string" ? req.params.code.trim().toUpperCase() : "";
    if (!CODE_REGEX.test(rawCode)) {
      return res.status(400).json({ error: "Invalid department code." });
    }

    const [deptColl, studentsColl] = await Promise.all([
      getDepartmentsCollection(),
      getStudentsCollection(),
    ]);

    await ensureSeededDepartments(deptColl, studentsColl);

    const enrolledCount = await studentsColl.countDocuments({
      department: { $regex: `^${escapeRegex(rawCode)}$`, $options: "i" },
    });
    if (enrolledCount > 0) {
      return res.status(409).json({
        error: `Cannot delete ${rawCode} while ${enrolledCount} enrolled student(s) are assigned to it.`,
      });
    }

    const result = await deptColl.deleteOne({
      code: { $regex: `^${escapeRegex(rawCode)}$`, $options: "i" },
    });

    if (result.deletedCount === 0) {
      return res.status(404).json({
        error: `Department ${rawCode} was not found.`,
      });
    }

    return res.status(200).json({
      message: `Department ${rawCode} deleted successfully.`,
      code: rawCode,
    });
  } catch (err) {
    return next(err);
  }
}

module.exports = {
  ensureSeededDepartments,
  listDepartments,
  createDepartment,
  deleteDepartment,
};
