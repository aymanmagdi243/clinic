// data.js - shared file (used by Member 7 and Member 8)
// Data is saved in the browser (localStorage). No server.

function getData(key) {
  var text = localStorage.getItem(key);
  if (text == null) { return []; }
  return JSON.parse(text);
}

function saveData(key, list) {
  localStorage.setItem(key, JSON.stringify(list));
}

// find one item in a list. Example: findItem(doctors, "doctorId", 2)
function findItem(list, field, value) {
  for (var i = 0; i < list.length; i++) {
    if (list[i][field] == value) { return list[i]; }
  }
  return null;
}

// next free id for a new item
function nextId(list, field) {
  var max = 0;
  for (var i = 0; i < list.length; i++) {
    if (list[i][field] > max) { max = list[i][field]; }
  }
  return max + 1;
}

function today() {
  return new Date().toISOString().slice(0, 10);
}

// ---------- login ----------
// role is "patient", "doctor" or "admin"
function login(role, email, password) {
  var list = getData(role + "s");           // "doctor" -> "doctors"
  for (var i = 0; i < list.length; i++) {
    if (list[i].email.toLowerCase() == email.toLowerCase() && list[i].passwordHash == password) {
      var user = { role: role, id: list[i][role + "Id"] };   // "doctor" -> doctorId
      sessionStorage.setItem("user", JSON.stringify(user));
      return true;
    }
  }
  return false;
}

function logout() {
  sessionStorage.removeItem("user");
}

// who is logged in now? returns {role, id} or null
function getUser() {
  var text = sessionStorage.getItem("user");
  if (text == null) { return null; }
  return JSON.parse(text);
}

// put at the top of every page: stops users with the wrong role
function checkRole(role) {
  var text = sessionStorage.getItem("user");
  if (text == null) { location.href = "index.html"; return null; }
  var user = JSON.parse(text);
  if (user.role != role) { location.href = "index.html"; return null; }
  return user;
}

// ---------- appointment rules ----------
// A slot is taken if it has a SCHEDULED or CONFIRMED appointment
function isSlotTaken(slotId) {
  var appts = getData("appointments");
  for (var i = 0; i < appts.length; i++) {
    if (appts[i].slotId == slotId) {
      if (appts[i].status == "SCHEDULED" || appts[i].status == "CONFIRMED") { return true; }
    }
  }
  return false;
}

function setSlotAvailable(slotId, value) {
  var slots = getData("timeSlots");
  var slot = findItem(slots, "slotId", slotId);
  slot.isAvailable = value;
  saveData("timeSlots", slots);
}

// returns "OK" or an error message
function bookAppointment(patientId, slotId) {
  var slot = findItem(getData("timeSlots"), "slotId", slotId);
  if (slot == null) { return "Slot not found"; }
  if (slot.isAvailable == false || isSlotTaken(slotId)) {
    return "Scheduling conflict: this slot is already booked";
  }
  var appts = getData("appointments");
  var appt = {
    appointmentId: nextId(appts, "appointmentId"),
    patientId: patientId,
    doctorId: slot.doctorId,
    slotId: slotId,
    createdAt: new Date().toISOString(),
    status: "CONFIRMED",
    notes: ""
  };
  appts.push(appt);
  saveData("appointments", appts);
  setSlotAvailable(slotId, false);
  return "OK";
}

function changeStatus(appointmentId, newStatus, notes) {
  var appts = getData("appointments");
  var appt = findItem(appts, "appointmentId", appointmentId);
  appt.status = newStatus;
  if (notes != "") { appt.notes = notes; }
  saveData("appointments", appts);
  if (newStatus == "CANCELLED") {
    setSlotAvailable(appt.slotId, true);     // cancelled = slot is free again
  }
}

function cancelAppointment(appointmentId, reason) {
  changeStatus(appointmentId, "CANCELLED", reason);
}

// returns "OK" or an error message
function rescheduleAppointment(appointmentId, newSlotId) {
  var appts = getData("appointments");
  var appt = findItem(appts, "appointmentId", appointmentId);
  var newSlot = findItem(getData("timeSlots"), "slotId", newSlotId);
  if (newSlot == null || newSlot.isAvailable == false || isSlotTaken(newSlotId)) {
    return "Scheduling conflict: this slot is already booked";
  }
  setSlotAvailable(appt.slotId, true);
  setSlotAvailable(newSlotId, false);
  appt.slotId = newSlotId;
  appt.doctorId = newSlot.doctorId;
  saveData("appointments", appts);
  return "OK";
}

// ---------- sample data (runs only the first time) ----------
function addSampleData() {
  saveData("specialties", [
    { specialtyId: 1, name: "Cardiology", description: "Heart" },
    { specialtyId: 2, name: "Dentistry", description: "Teeth" },
    { specialtyId: 3, name: "Dermatology", description: "Skin" },
    { specialtyId: 4, name: "Pediatrics", description: "Children" }
  ]);
  saveData("admins", [
    { adminId: 1, fullName: "Clinic Admin", email: "admin@clinic.com", phone: "01000000000", passwordHash: "1234" }
  ]);
  saveData("doctors", [
    { doctorId: 1, fullName: "Dr. Ahmed", email: "ahmed@clinic.com", phone: "01011111111", specialtyId: 1, licenseNumber: "L-100", consultationFee: 300, passwordHash: "1234" },
    { doctorId: 2, fullName: "Dr. Sara", email: "sara@clinic.com", phone: "01022222222", specialtyId: 2, licenseNumber: "L-200", consultationFee: 250, passwordHash: "1234" },
    { doctorId: 3, fullName: "Dr. Omar", email: "omar@clinic.com", phone: "01055555555", specialtyId: 3, licenseNumber: "L-300", consultationFee: 280, passwordHash: "1234" },
    { doctorId: 4, fullName: "Dr. Mona", email: "mona@clinic.com", phone: "01066666666", specialtyId: 4, licenseNumber: "L-400", consultationFee: 200, passwordHash: "1234" }
  ]);
  saveData("patients", [
    { patientId: 1, fullName: "Omar Khaled", email: "omar@mail.com", phone: "01033333333", gender: "Male", passwordHash: "1234" },
    { patientId: 2, fullName: "Mona Adel", email: "mona@mail.com", phone: "01044444444", gender: "Female", passwordHash: "1234" }
  ]);

  // slots: 4 doctors x 3 days x 3 times
  var slots = [];
  var id = 1;
  var times = ["09:00", "10:00", "11:00"];
  var ends = ["10:00", "11:00", "12:00"];
  for (var doctor = 1; doctor <= 4; doctor++) {
    for (var day = 0; day < 3; day++) {
      var date = new Date(Date.now() + day * 86400000).toISOString().slice(0, 10);
      for (var t = 0; t < 3; t++) {
        slots.push({ slotId: id, doctorId: doctor, date: date, startTime: times[t], endTime: ends[t], isAvailable: true });
        id = id + 1;
      }
    }
  }
  saveData("timeSlots", slots);
  saveData("appointments", []);
  bookAppointment(1, 1);   // two sample appointments
  bookAppointment(2, 10);
  localStorage.setItem("sampleDone2", "yes");
}

if (localStorage.getItem("sampleDone2") == null) { addSampleData(); }
