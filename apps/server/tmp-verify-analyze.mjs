const base = "http://localhost:3001";

(async () => {
  let r = await fetch(base + "/api/auth/aadhaar/send-otp", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ aadhaarNumber: "111111111111" }),
  });
  console.log("send", r.status);

  r = await fetch(base + "/api/auth/aadhaar/verify-otp", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ aadhaarNumber: "111111111111", otp: "123456" }),
  });
  const auth = await r.json();
  console.log("verify", r.status, !!auth.token);

  const token = auth.token;

  r = await fetch(base + "/api/patients?status=WAITING", {
    headers: { Authorization: "Bearer " + token },
  });
  const patients = await r.json();
  console.log(
    "patients",
    r.status,
    Array.isArray(patients),
    Array.isArray(patients?.[0]?.vitals?.symptoms),
    patients?.[0]?.vitals?.symptoms,
  );

  r = await fetch(base + "/api/ai/analyze", {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Authorization: "Bearer " + token,
    },
    body: JSON.stringify({
      transcript: "Patient has headache",
      symptoms: patients?.[0]?.vitals?.symptoms,
      vitals: patients?.[0]?.vitals,
    }),
  });
  const analyzeArray = await r.json();
  console.log("analyze-array", r.status, Array.isArray(analyzeArray.cleanedSymptoms), analyzeArray.cleanedSymptoms);

  r = await fetch(base + "/api/ai/analyze", {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Authorization: "Bearer " + token,
    },
    body: JSON.stringify({
      transcript: "Patient has headache",
      symptoms: '["headache","fever"]',
      vitals: patients?.[0]?.vitals,
    }),
  });
  const analyzeString = await r.json();
  console.log("analyze-string", r.status, Array.isArray(analyzeString.cleanedSymptoms), analyzeString.cleanedSymptoms);
})().catch((e) => {
  console.error("verify script failed", e);
  process.exit(1);
});
