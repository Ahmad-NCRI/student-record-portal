const express = require("express");
const {
  listDepartments,
  createDepartment,
  deleteDepartment,
} = require("../controllers/departmentController");

const router = express.Router();

router.get("/", listDepartments);
router.post("/", createDepartment);
router.delete("/:code", deleteDepartment);

module.exports = router;
