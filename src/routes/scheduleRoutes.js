const express = require("express");
const {
  createSchedule,
  getScheduleByRoom,
  getRoomTimetable,
  updateSchedule,
  deleteSchedules,
  deleteSpecificSched,
} = require("../controllers/scheduleController");

const router = express.Router();

router.post("/", createSchedule);
router.get("/roomsched/:roomId", getScheduleByRoom);
router.get("/:roomId/timetable", getRoomTimetable);
router.put("/:id", updateSchedule);
router.delete("/", deleteSchedules);
router.delete("/:id/sched", deleteSpecificSched);

module.exports = router;
