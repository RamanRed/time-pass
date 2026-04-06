const BASE_URL = process.env.BASE_URL || "http://localhost:3001/api";

const results = [];

function pushResult(name, pass, status, expected, detail = "") {
  results.push({ name, pass, status, expected, detail });
}

function fmtExpected(expected) {
  return Array.isArray(expected) ? expected.join("|") : String(expected);
}

async function request(name, {
  method = "GET",
  path,
  token,
  json,
  formData,
  expected = [200],
}) {
  const headers = {};
  if (token) headers.Authorization = `Bearer ${token}`;

  let body;
  if (json !== undefined) {
    headers["Content-Type"] = "application/json";
    body = JSON.stringify(json);
  } else if (formData) {
    body = formData;
  }

  try {
    const res = await fetch(`${BASE_URL}${path}`, { method, headers, body });
    const contentType = res.headers.get("content-type") || "";

    let parsed;
    if (contentType.includes("application/json")) {
      parsed = await res.json();
    } else {
      parsed = await res.text();
    }

    const pass = expected.includes(res.status);
    pushResult(name, pass, res.status, expected, pass ? "" : JSON.stringify(parsed).slice(0, 250));

    return { pass, status: res.status, body: parsed };
  } catch (err) {
    pushResult(name, false, "ERR", expected, err?.message || String(err));
    return { pass: false, status: "ERR", body: null };
  }
}

async function loginByAadhaar(aadhaar) {
  await request(`auth.sendOtp (${aadhaar})`, {
    method: "POST",
    path: "/auth/aadhaar/send-otp",
    json: { aadhaarNumber: aadhaar },
    expected: [200],
  });

  const verify = await request(`auth.verifyOtp (${aadhaar})`, {
    method: "POST",
    path: "/auth/aadhaar/verify-otp",
    json: { aadhaarNumber: aadhaar, otp: "123456" },
    expected: [200],
  });

  if (!verify.body || !verify.body.token) {
    throw new Error(`Failed to obtain token for Aadhaar ${aadhaar}`);
  }

  return verify.body;
}

function randomAadhaar() {
  // 12-digit pseudo-random number (non-production test only)
  return String(Math.floor(1e11 + Math.random() * 9e11));
}

function tomorrowIso() {
  const d = new Date();
  d.setDate(d.getDate() + 1);
  d.setHours(10, 0, 0, 0);
  return d.toISOString();
}

(async () => {
  console.log(`\n▶ Route smoke test started against: ${BASE_URL}\n`);

  // Seeded users from src/seed.ts
  const doctor = await loginByAadhaar("111111111111");
  const nurse = await loginByAadhaar("000000000000");
  const patient = await loginByAadhaar("222222222222");

  const doctorToken = doctor.token;
  const nurseToken = nurse.token;
  const patientToken = patient.token;

  // Auth routes used by frontend
  await request("auth.me (doctor)", { path: "/auth/me", token: doctorToken, expected: [200] });
  await request("auth.me (nurse)", { path: "/auth/me", token: nurseToken, expected: [200] });
  await request("auth.me (patient)", { path: "/auth/me", token: patientToken, expected: [200] });

  await request("auth.profile.patch (patient)", {
    method: "PATCH",
    path: "/auth/profile",
    token: patientToken,
    json: { emergencyContact: `+91 90000${Date.now().toString().slice(-5)}` },
    expected: [200],
  });

  // Patient routes
  const searchExisting = await request("patients.search (existing)", {
    path: "/patients/search?aadhaar=222222222222",
    token: nurseToken,
    expected: [200],
  });

  const existingPatientId = searchExisting.body?.patient?.id;

  await request("patients.list", {
    path: "/patients",
    token: nurseToken,
    expected: [200],
  });

  if (existingPatientId) {
    await request("patients.getById", {
      path: `/patients/${existingPatientId}`,
      token: nurseToken,
      expected: [200],
    });
  }

  const newAadhaar = randomAadhaar();
  const createPatient = await request("patients.create", {
    method: "POST",
    path: "/patients",
    token: nurseToken,
    json: {
      name: "Smoke Test Patient",
      gender: "Other",
      aadhaarNumber: newAadhaar,
      phone: "9999999999",
      vitals: {
        bloodPressure: "118/76",
        heartRate: 74,
        temperature: 98.4,
        oxygenSat: 99,
        symptoms: ["headache"],
      },
    },
    expected: [201],
  });

  const newPatientId = createPatient.body?.id;

  if (newPatientId) {
    await request("patients.update", {
      method: "PATCH",
      path: `/patients/${newPatientId}`,
      token: nurseToken,
      json: {
        phone: "8888888888",
        emergencyContact: "+91 9876543210",
      },
      expected: [200],
    });

    await request("patients.revisit", {
      method: "POST",
      path: `/patients/${newPatientId}/revisit`,
      token: nurseToken,
      json: {
        status: "WAITING",
        vitals: {
          bloodPressure: "120/80",
          heartRate: 78,
          symptoms: ["headache", "fatigue"],
        },
      },
      expected: [200],
    });

    await request("patients.updateStatus", {
      method: "PATCH",
      path: `/patients/${newPatientId}/status`,
      token: nurseToken,
      json: { status: "WAITING" },
      expected: [200],
    });
  }

  // Consult routes
  let consultId;
  if (newPatientId) {
    const consultCreate = await request("consults.create", {
      method: "POST",
      path: "/consults",
      token: doctorToken,
      json: { patientId: newPatientId },
      expected: [200, 201],
    });

    consultId = consultCreate.body?.id;

    if (consultId) {
      await request("consults.getById", {
        path: `/consults/${consultId}`,
        token: doctorToken,
        expected: [200],
      });

      await request("consults.update", {
        method: "PATCH",
        path: `/consults/${consultId}`,
        token: doctorToken,
        json: {
          icdCodes: [{ code: "R51", description: "Headache" }],
          symptoms: "Headache and fatigue",
          prescription: "Paracetamol 500mg SOS",
          followUpDate: tomorrowIso(),
          finalized: true,
        },
        expected: [200],
      });

      await request("patients.consults (doctor)", {
        path: `/patients/${newPatientId}/consults`,
        token: doctorToken,
        expected: [200],
      });
    }
  }

  await request("consults.listByDoctor", {
    path: "/consults",
    token: doctorToken,
    expected: [200],
  });

  // Follow-up routes
  const followUps = await request("followUps.list", {
    path: "/follow-ups",
    token: doctorToken,
    expected: [200],
  });

  let followUpId;
  if (Array.isArray(followUps.body) && followUps.body.length > 0) {
    followUpId = followUps.body[0]?.id;
  }

  if (newPatientId) {
    await request("followUps.getByPatient", {
      path: `/follow-ups/patient/${newPatientId}`,
      token: doctorToken,
      expected: [200],
    });
  }

  if (followUpId) {
    await request("followUps.getById", {
      path: `/follow-ups/${followUpId}`,
      token: doctorToken,
      expected: [200],
    });

    await request("followUps.updateStatus", {
      method: "PATCH",
      path: `/follow-ups/${followUpId}/status`,
      token: doctorToken,
      json: { status: "PENDING" },
      expected: [200],
    });
  }

  // AI routes used by frontend
  await request("ai.analyze", {
    method: "POST",
    path: "/ai/analyze",
    token: doctorToken,
    json: {
      transcript: "Patient has headache and mild fever.",
      symptoms: ["headache", "fever"],
    },
    expected: [200],
  });

  await request("ai.summarize", {
    method: "POST",
    path: "/ai/summarize",
    token: doctorToken,
    json: {
      soap: {
        subjective: "Headache for 2 days",
        objective: "Vitals stable",
        assessment: "Likely tension headache",
        plan: "Hydration and rest",
      },
      icdCodes: [{ code: "R51", description: "Headache" }],
      symptoms: ["headache"],
      patientName: "Smoke Test Patient",
    },
    expected: [200],
  });

  await request("ai.transcribe", {
    method: "POST",
    path: "/ai/transcribe",
    token: doctorToken,
    json: {
      audio: "AAA=",
      mimeType: "audio/webm",
    },
    expected: [503, 429, 500],
  });

  const suggest = await request("ai.suggest", {
    method: "POST",
    path: "/ai/suggest",
    token: doctorToken,
    json: { symptoms: "headache fever" },
    expected: [200, 500],
  });

  if (suggest.status === 200 && suggest.body?.session_id && Array.isArray(suggest.body?.all_diseases) && suggest.body.all_diseases.length > 0) {
    const selectedCode = suggest.body.all_diseases[0]?.icd_10_code;
    if (selectedCode) {
      await request("ai.suggestConfirm", {
        method: "POST",
        path: "/ai/suggest/confirm",
        token: doctorToken,
        json: {
          session_id: suggest.body.session_id,
          selected_icd_codes: [selectedCode],
          patient_info: { name_family: "Test", name_given: ["Smoke"], gender: "unknown" },
        },
        expected: [200, 422, 500],
      });
    }
  }

  // Upload route (cloudinary may be unconfigured in local env)
  const tinyPng = Buffer.from(
    "iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8Xw8AAoMBgA8r8xEAAAAASUVORK5CYII=",
    "base64",
  );
  const blob = new Blob([tinyPng], { type: "image/png" });
  const fd = new FormData();
  fd.append("file", blob, "tiny.png");

  await request("upload.image", {
    method: "POST",
    path: "/upload/image",
    token: patientToken,
    formData: fd,
    expected: [200, 500],
  });

  // Appointment routes
  let appointmentId;
  if (newPatientId) {
    const apptCreate = await request("appointments.create", {
      method: "POST",
      path: "/appointments",
      token: patientToken,
      json: {
        patientId: newPatientId,
        type: "inClinic",
        reason: "FollowUp",
        symptoms: "headache",
        preferredDate: tomorrowIso(),
        timeSlot: "10:00 AM - 10:30 AM",
        mobile: "9999999999",
      },
      expected: [201],
    });

    appointmentId = apptCreate.body?.id;
  }

  await request("appointments.list (doctor)", {
    path: "/appointments",
    token: doctorToken,
    expected: [200],
  });

  await request("appointments.listMine (patient)", {
    path: "/appointments/my",
    token: patientToken,
    expected: [200],
  });

  if (appointmentId) {
    await request("appointments.getById", {
      path: `/appointments/${appointmentId}`,
      token: patientToken,
      expected: [200],
    });

    await request("appointments.update (doctor)", {
      method: "PATCH",
      path: `/appointments/${appointmentId}`,
      token: doctorToken,
      json: {
        status: "confirmed",
        doctorId: doctor.body?.user?.id,
        doctorName: doctor.body?.user?.name,
      },
      expected: [200],
    });

    await request("appointments.updateStatus", {
      method: "PATCH",
      path: `/appointments/${appointmentId}/status`,
      token: patientToken,
      json: { status: "cancelled" },
      expected: [200],
    });
  }

  // Follow-up call routes used by frontend (list/get/cancel)
  let callId;
  if (newPatientId && consultId) {
    const initCall = await request("followupCalls.initiate", {
      method: "POST",
      path: "/followup-calls/initiate",
      token: doctorToken,
      json: { patientId: newPatientId, consultId },
      expected: [201, 409],
    });

    callId = initCall.body?.id || initCall.body?.callId;
  }

  const callList = await request("followupCalls.list", {
    path: "/followup-calls",
    token: doctorToken,
    expected: [200],
  });

  if (!callId && Array.isArray(callList.body) && callList.body.length > 0) {
    callId = callList.body[0]?.id;
  }

  if (callId) {
    await request("followupCalls.getById", {
      path: `/followup-calls/${callId}`,
      token: doctorToken,
      expected: [200],
    });

    await request("followupCalls.cancel", {
      method: "PATCH",
      path: `/followup-calls/${callId}/cancel`,
      token: doctorToken,
      expected: [200, 400],
    });
  }

  // Stats routes
  await request("stats.nurse", { path: "/stats/nurse", token: nurseToken, expected: [200] });
  await request("stats.doctor", { path: "/stats/doctor", token: doctorToken, expected: [200] });
  await request("stats.patient", { path: "/stats/patient", token: patientToken, expected: [200] });

  const passed = results.filter((r) => r.pass).length;
  const failed = results.length - passed;

  console.log("\n=== Route Smoke Test Summary ===");
  for (const r of results) {
    const marker = r.pass ? "✅" : "❌";
    console.log(`${marker} ${r.name}  [status=${r.status}, expected=${fmtExpected(r.expected)}]${r.detail ? ` -> ${r.detail}` : ""}`);
  }

  console.log(`\nTotal: ${results.length} | Passed: ${passed} | Failed: ${failed}`);

  if (failed > 0) {
    process.exitCode = 1;
  }
})();
