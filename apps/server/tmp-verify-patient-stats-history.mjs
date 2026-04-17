const base = "http://localhost:3001";

async function parse(res) {
  const txt = await res.text();
  try { return JSON.parse(txt); } catch { return txt; }
}

(async () => {
  let r = await fetch(base + "/api/auth/aadhaar/send-otp", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ aadhaarNumber: "222222222222" }),
  });
  console.log("send otp", r.status);

  r = await fetch(base + "/api/auth/aadhaar/verify-otp", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ aadhaarNumber: "222222222222", otp: "123456" }),
  });
  const auth = await parse(r);
  console.log("verify", r.status, auth.user?.id, auth.user?.role);

  const token = auth.token;
  const userId = auth.user?.id;

  r = await fetch(base + "/api/stats/patient", {
    headers: { Authorization: `Bearer ${token}` },
  });
  const stats = await parse(r);
  console.log("stats", r.status, stats);

  r = await fetch(base + `/api/patients/${userId}/consults`, {
    headers: { Authorization: `Bearer ${token}` },
  });
  const consults = await parse(r);
  const finalizedCount = Array.isArray(consults)
    ? consults.filter((c) => c.finalized).length
    : null;
  console.log("history", r.status, "total", Array.isArray(consults) ? consults.length : consults, "finalized", finalizedCount);
})();
