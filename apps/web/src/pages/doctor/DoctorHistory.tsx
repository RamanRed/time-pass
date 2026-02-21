import { useDoctorHistory } from "@/hooks/useDoctorHistory";
import type { IcdCode } from "@vox/shared-types";

export default function DoctorHistory() {
  const { consults, loading, error } = useDoctorHistory();

  if (loading) {
    return <div className="p-6 text-muted-foreground">Loading history...</div>;
  }

  if (error) {
    return <div className="p-6 text-red-500">{error}</div>;
  }

  return (
    <div className="space-y-6 p-6">
      <h1 className="text-2xl font-semibold">Consultation History</h1>

      {consults.length === 0 ? (
        <p className="text-muted-foreground">No consultations yet.</p>
      ) : (
        <div className="overflow-x-auto rounded-xl border border-gray-200 bg-white shadow-sm">
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b bg-gray-50 text-left text-muted-foreground">
                <th className="px-4 py-3 font-medium">Patient</th>
                <th className="px-4 py-3 font-medium">Date</th>
                <th className="px-4 py-3 font-medium">ICD Codes</th>
                <th className="px-4 py-3 font-medium">Status</th>
              </tr>
            </thead>
            <tbody>
              {consults.map((c) => {
                const icdCodes = (c.icdCodes as IcdCode[] | null) || [];
                return (
                  <tr key={c.id} className="border-b last:border-0">
                    <td className="px-4 py-3 font-medium">{c.patient.name}</td>
                    <td className="px-4 py-3 text-muted-foreground">
                      {new Date(c.createdAt).toLocaleDateString()}
                    </td>
                    <td className="px-4 py-3">
                      {icdCodes.length > 0 ? (
                        <div className="flex flex-wrap gap-1">
                          {icdCodes.map((icd) => (
                            <span
                              key={icd.code}
                              className="inline-block rounded bg-gray-100 px-2 py-0.5 text-xs"
                              title={icd.description}
                            >
                              {icd.code}
                            </span>
                          ))}
                        </div>
                      ) : (
                        <span className="text-muted-foreground">—</span>
                      )}
                    </td>
                    <td className="px-4 py-3">
                      <span
                        className={`inline-block rounded-full px-2.5 py-0.5 text-xs font-medium ${
                          c.finalized
                            ? "bg-green-100 text-green-700"
                            : "bg-amber-100 text-amber-700"
                        }`}
                      >
                        {c.finalized ? "Finalized" : "In Progress"}
                      </span>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
