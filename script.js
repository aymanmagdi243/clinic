// Patient side (Member 7)
// Used by index.html and the patient-*.html pages. data.js must be loaded first.

// the patient who is logged in now (or null)
function getPatient() {
    let user = getUser();
    if (user === null || user.role !== "patient") {
        return null;
    }
    return findItem(getData("patients"), "patientId", user.id);
}

// is this email already used by any patient, doctor or admin?
function emailUsed(email) {
    let lists = [getData("patients"), getData("doctors"), getData("admins")];
    for (let i = 0; i < lists.length; i++) {
        for (let j = 0; j < lists[i].length; j++) {
            if (lists[i][j].email.toLowerCase() === email) {
                return true;
            }
        }
    }
    return false;
}

// ---------- index.html ----------

// Register Patient
function doRegister() {
    let name = document.getElementById("fullName").value.trim();
    let email = document.getElementById("email").value.trim().toLowerCase();
    let phone = document.getElementById("phone").value.trim();
    let gender = document.getElementById("gender").value;
    let password = document.getElementById("password").value;

    if (name === "" || email === "" || password === "") {
        alert("Please enter all required information");
        return;
    }

    // simple email check: something@something.something
    let at = email.indexOf("@");
    let dot = email.lastIndexOf(".");
    if (at < 1 || dot < at + 2 || dot === email.length - 1) {
        alert("Please enter a valid email");
        return;
    }

    if (emailUsed(email) === true) {
        alert("This email is already registered");
        return;
    }

    let patients = getData("patients");
    let patient = {
        patientId: nextId(patients, "patientId"),
        fullName: name,
        email: email,
        phone: phone,
        gender: gender,
        passwordHash: password
    };
    patients.push(patient);
    saveData("patients", patients);

    document.getElementById("registerForm").reset();
    document.getElementById("loginEmail").value = email;
    alert("Registration Successful. Your Patient ID is " + patient.patientId + "\nNow you can login");
}

// Login (patient, doctor or admin)
function doLogin() {
    let email = document.getElementById("loginEmail").value.trim().toLowerCase();
    let password = document.getElementById("loginPassword").value;
    let role = document.getElementById("role").value;

    if (email === "" || password === "") {
        alert("Please enter your email and password");
        return;
    }

    if (login(role, email, password) === true) {
        if (role === "doctor") {
            location.href = "doctor-dashboard.html";
        } else if (role === "admin") {
            location.href = "admin-dashboard.html";
        } else {
            location.href = "patient-dashboard.html";
        }
    } else {
        alert("Invalid Email or Password");
    }
}

// ---------- patient-doctors.html ----------

// Search Doctors (by specialty, "" = all)
function searchDoctors() {
    let specialtyId = document.getElementById("specialty").value;
    let doctors = getData("doctors");
    let specialties = getData("specialties");
    let html = "<tr><th>Name</th><th>Specialty</th><th>Fee</th><th>Action</th></tr>";
    let count = 0;
    for (let i = 0; i < doctors.length; i++) {
        let d = doctors[i];
        if (specialtyId === "" || d.specialtyId == specialtyId) {
            count = count + 1;
            let sp = findItem(specialties, "specialtyId", d.specialtyId);
            html = html + "<tr><td>" + d.fullName + "</td><td>" + sp.name + "</td><td>" + d.consultationFee +
                   '</td><td><a href="patient-book.html?doctor=' + d.doctorId + '">Book</a></td></tr>';
        }
    }
    if (count === 0) {
        html = "";
    }
    document.getElementById("table").innerHTML = html;
    document.getElementById("message").textContent = "Doctors found: " + count;
}

// ---------- patient-book.html ----------

// fill the doctor list in the booking page
function fillDoctors() {
    let doctors = getData("doctors");
    let select = document.getElementById("doctor");
    select.innerHTML = "";
    for (let i = 0; i < doctors.length; i++) {
        select.innerHTML = select.innerHTML + '<option value="' + doctors[i].doctorId + '">' + doctors[i].fullName + '</option>';
    }
    // coming from the Doctors page: patient-book.html?doctor=2
    let wanted = new URLSearchParams(location.search).get("doctor");
    if (wanted !== null) {
        select.value = wanted;
    }
    loadTimes();
}

// show only the available slots of the chosen doctor and date
function loadTimes() {
    let doctorId = document.getElementById("doctor").value;
    let date = document.getElementById("date").value;
    let slots = getData("timeSlots");
    let html = "";
    for (let i = 0; i < slots.length; i++) {
        let s = slots[i];
        if (s.doctorId == doctorId && s.date === date && s.isAvailable === true) {
            html = html + '<option value="' + s.slotId + '">' + s.startTime + ' - ' + s.endTime + '</option>';
        }
    }
    if (html === "") {
        html = '<option value="">No slots available</option>';
    }
    document.getElementById("time").innerHTML = html;
}

// Book Appointment
function doBook() {
    let patient = getPatient();
    if (patient === null) {
        alert("Please login first");
        return;
    }

    let slotId = document.getElementById("time").value;
    if (slotId === "") {
        alert("Please choose an available time");
        return;
    }

    let result = bookAppointment(patient.patientId, Number(slotId));
    if (result === "OK") {
        alert("Appointment Booked Successfully");
        location.href = "patient-appointments.html";
    } else {
        alert(result);
        loadTimes();
    }
}

// ---------- patient-appointments.html ----------

// draw my appointments (only mine)
function showAppointments() {
    let patient = getPatient();
    let appts = getData("appointments");
    let html = "<tr><th>Doctor</th><th>Date</th><th>Time</th><th>Status</th><th>Type</th><th>Action</th></tr>";
    let count = 0;
    for (let i = 0; i < appts.length; i++) {
        let a = appts[i];
        if (a.patientId == patient.patientId) {
            count = count + 1;
            let slot = findItem(getData("timeSlots"), "slotId", a.slotId);
            let doctor = findItem(getData("doctors"), "doctorId", a.doctorId);
            let type = "Previous";
            let buttons = "";
            if ((a.status === "SCHEDULED" || a.status === "CONFIRMED") && slot.date >= today()) {
                type = "Upcoming";
                buttons = '<button type="button" onclick="doReschedule(' + a.appointmentId + ')">Reschedule</button> ' +
                          '<button type="button" onclick="doCancel(' + a.appointmentId + ')">Cancel</button>';
            }
            html = html + "<tr><td>" + doctor.fullName + "</td><td>" + slot.date + "</td><td>" + slot.startTime + "</td><td>" + a.status + "</td><td>" + type + "</td><td>" + buttons + "</td></tr>";
        }
    }
    let message = "";
    if (count === 0) {
        html = "";
        message = "No appointments yet.";
    }
    document.getElementById("table").innerHTML = html;
    document.getElementById("message").textContent = message;
}

// make sure the appointment belongs to the logged in patient
function getMyAppointment(id) {
    let patient = getPatient();
    let appt = findItem(getData("appointments"), "appointmentId", id);
    if (patient === null || appt === null || appt.patientId != patient.patientId) {
        alert("This is not your appointment");
        return null;
    }
    return appt;
}

// Cancel Appointment
function doCancel(id) {
    let appt = getMyAppointment(id);
    if (appt === null) { return; }
    if (confirm("Cancel this appointment?") === false) { return; }

    cancelAppointment(id, "Cancelled by patient");   // also frees the slot
    alert("Appointment Cancelled");
    showAppointments();
}

// Reschedule Appointment (same doctor, another available slot)
function doReschedule(id) {
    let appt = getMyAppointment(id);
    if (appt === null) { return; }

    let newDate = prompt("Enter New Date (YYYY-MM-DD):");
    if (newDate === null || newDate === "") { return; }

    let slots = getData("timeSlots");
    let available = "";
    for (let i = 0; i < slots.length; i++) {
        if (slots[i].doctorId == appt.doctorId && slots[i].date === newDate && slots[i].isAvailable === true) {
            available = available + slots[i].startTime + "  ";
        }
    }
    if (available === "") {
        alert("No available slots on this date");
        return;
    }

    let newTime = prompt("Available times: " + available + "\nEnter New Time:");
    if (newTime === null || newTime === "") { return; }

    let newSlot = null;
    for (let j = 0; j < slots.length; j++) {
        if (slots[j].doctorId == appt.doctorId && slots[j].date === newDate && slots[j].startTime === newTime && slots[j].isAvailable === true) {
            newSlot = slots[j];
        }
    }
    if (newSlot === null) {
        alert("Please choose one of the available times");
        return;
    }

    let result = rescheduleAppointment(id, newSlot.slotId);
    if (result === "OK") {
        alert("Appointment Rescheduled");
    } else {
        alert(result);
    }
    showAppointments();
}

// ---------- patient-profile.html ----------

// fill the form with the logged in patient's data
function showProfile() {
    let patient = getPatient();
    document.getElementById("patientId").value = patient.patientId;
    document.getElementById("fullName").value = patient.fullName;
    document.getElementById("email").value = patient.email;
    document.getElementById("phone").value = patient.phone;
    document.getElementById("gender").value = patient.gender;
}

// Update Patient Profile
function doUpdateProfile() {
    let patient = getPatient();
    let name = document.getElementById("fullName").value.trim();
    if (name === "") {
        alert("Please enter your name");
        return;
    }

    let patients = getData("patients");
    let p = findItem(patients, "patientId", patient.patientId);
    p.fullName = name;
    p.phone = document.getElementById("phone").value.trim();
    p.gender = document.getElementById("gender").value;
    saveData("patients", patients);
    alert("Profile Updated Successfully");
}
