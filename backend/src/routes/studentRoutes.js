const express = require("express");
const {
  listStudents,
  getNextStudentId,
  getStudentById,
  createStudent,
  updateStudent,
  deleteStudent,
} = require("../controllers/studentController");

const router = express.Router();

router.get("/", listStudents);
router.get("/next-id", getNextStudentId);
router.get("/:studentId", getStudentById);
router.post("/", createStudent);
router.put("/:studentId", updateStudent);
router.delete("/:studentId", deleteStudent);

module.exports = router;
