const express = require('express');
const {
  getYearSection,
  createYearSection,
  updateYearSection,
  deleteYearSection,
} = require ("../controllers/yearSectionController");

const router = express.Router();

router.get("/", getYearSection);
router.post("/", createYearSection);
router.put("/:id", updateYearSection);
router.delete("/", deleteYearSection);

module.exports = router;
