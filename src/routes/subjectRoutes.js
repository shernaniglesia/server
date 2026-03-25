const express = require('express');
const {
  getSubject,
  createSubject,
  updateSubject,
  deleteSubject,
} = require ("./../controllers/subjectController");

const router = express.Router();

router.get("/", getSubject);
router.post("/", createSubject);
router.put("/:id", updateSubject);
router.delete("/", deleteSubject);

module.exports = router;